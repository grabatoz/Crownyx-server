import { BULK_FEATURE_DETAIL_RE } from './bulk-import-patterns';

/**
 * Split outer list for the `attributes` / `key_features` columns.
 * Accepts `;` and newline (and Windows `\r\n`) as separators so users may put one item per line in Excel cells.
 */
function splitSemicolonList(raw: string): string[] {
  if (!String(raw).trim()) {
    return [];
  }
  return String(raw)
    .split(/[;\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const SPECIFICATION_CELL_KEYS = [
  'specifications',
  'specification',
  'spec_table',
  'specs_table',
];

export type SpecificationPart = { label: string; value: string; order: number };

/**
 * **`specifications`** column (aliases: **`specification`**, **`spec_table`**, **`specs_table`**).
 * Pattern: `Label: Value;Label: Value` (separators `;` or newline).
 * Each pair is split on the **first `:`** only; subsequent colons stay in the value.
 * Maps to the **Specifications (label/value table)** shown on the product edit page.
 */
export function buildSpecificationsFromRow(cells: Map<string, string>): SpecificationPart[] {
  let raw = '';
  for (const k of SPECIFICATION_CELL_KEYS) {
    const v = (cells.get(k) ?? '').trim();
    if (v) {
      raw = v;
      break;
    }
  }
  const out: SpecificationPart[] = [];
  let order = 0;
  for (const segment of splitSemicolonList(raw)) {
    const colon = segment.indexOf(':');
    if (colon === -1) {
      continue;
    }
    const label = segment.slice(0, colon).trim();
    const value = segment.slice(colon + 1).trim();
    if (label.length === 0 || value.length === 0) {
      continue;
    }
    out.push({ label, value, order: order++ });
  }
  return out;
}

/**
 * **`key_features`** column: `string;string;…` → key feature bullets in order.
 */
export function buildKeyFeaturesFromRow(cells: Map<string, string>): string[] {
  return splitSemicolonList(cells.get('key_features') ?? '');
}

export type FeatureDetailPart = {
  order: number;
  title?: string;
  description?: string;
  mode?: 'imageText' | 'imageOnly';
};

export function buildFeatureDetailsFromRow(cells: Map<string, string>): FeatureDetailPart[] {
  const byI = new Map<number, { title: string; description: string; modeRaw: string }>();
  for (const [key, val] of cells) {
    const m = key.match(BULK_FEATURE_DETAIL_RE);
    if (m) {
      const n = Number(m[1]);
      const w = m[2] as 'title' | 'description' | 'mode';
      const o = byI.get(n) ?? { title: '', description: '', modeRaw: '' };
      if (w === 'title') {
        o.title = val;
      } else if (w === 'description') {
        o.description = val;
      } else {
        o.modeRaw = val;
      }
      byI.set(n, o);
    }
  }
  const out: FeatureDetailPart[] = [];
  for (const n of [...byI.keys()].sort((a, b) => a - b)) {
    const o = byI.get(n)!;
    const title = o.title?.trim() || undefined;
    const description = o.description?.trim() || undefined;
    const t = o.modeRaw.trim();
    const mode: 'imageText' | 'imageOnly' = t === 'imageOnly' ? 'imageOnly' : 'imageText';
    if (title || description) {
      out.push({ order: n - 1, title, description, mode });
    }
  }
  return out;
}

export function getCell(cells: Map<string, string>, key: string): string {
  return (cells.get(key) || '').trim();
}
