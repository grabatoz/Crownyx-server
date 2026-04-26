import * as XLSX from 'xlsx';
import { BadRequestException } from '@nestjs/common';
import { BULK_MAX_ROWS, normalizeBulkHeaderKey } from './bulk-import-patterns';

export type BulkSheetRow = {
  /** 1-based row index in the sheet (header is row 1) */
  excelRow: number;
  cells: Map<string, string>;
};

function isCsvFilename(name?: string): boolean {
  return !!name && name.toLowerCase().endsWith('.csv');
}

export type ParseFirstSheetOptions = {
  /** Max non-empty data rows (default: BULK_MAX_ROWS from product patterns) */
  maxDataRows?: number;
};

/**
 * @param originalname - Original file name; used to treat `.csv` with `XLSX.read` type `string` (buffer mode is for workbooks).
 */
export function parseFirstSheetToRows(
  buffer: Buffer,
  originalname?: string,
  options?: ParseFirstSheetOptions,
): BulkSheetRow[] {
  const wb = isCsvFilename(originalname)
    ? XLSX.read(
        buffer.toString('utf8').replace(/^\uFEFF/, ''),
        { type: 'string' },
      )
    : XLSX.read(buffer, { type: 'buffer' });
  const name = wb.SheetNames[0];
  if (!name) {
    throw new BadRequestException('The workbook has no sheets.');
  }
  const sheet = wb.Sheets[name];
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][];
  if (!matrix.length) {
    throw new BadRequestException('The first sheet is empty.');
  }
  const headerRaw = matrix[0] as unknown[];
  const headerKeys: string[] = headerRaw.map((h) => normalizeBulkHeaderKey(String(h)));
  if (headerKeys.every((k) => !k)) {
    throw new BadRequestException('The header row is empty.');
  }

  const out: BulkSheetRow[] = [];
  const maxDataRows = options?.maxDataRows ?? BULK_MAX_ROWS;
  for (let r = 1; r < matrix.length; r++) {
    if (out.length >= maxDataRows) {
      break;
    }
    const rowArr = matrix[r] as unknown[];
    const cells = new Map<string, string>();
    for (let c = 0; c < headerKeys.length; c++) {
      const k = headerKeys[c];
      if (!k) continue;
      const v = rowArr?.[c];
      const s = v === undefined || v === null ? '' : String(v).trim();
      cells.set(k, s);
    }
    if ([...cells.values()].every((v) => v === '')) {
      continue;
    }
    out.push({ excelRow: r + 1, cells });
  }
  return out;
}
