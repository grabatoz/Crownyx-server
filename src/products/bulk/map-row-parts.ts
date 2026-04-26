import {
  BULK_ATTR_LABEL_VALUE_RE,
  BULK_ATTR_SPEC_RE,
  BULK_FEATURE_DETAIL_RE,
  BULK_KEY_FEATURE_RE,
  BULK_PSPEC_LABEL_VALUE_RE,
} from './bulk-import-patterns';

function linesFromText(text: string): string[] {
  if (!String(text).trim()) {
    return [];
  }
  return String(text)
    .split(/\r\n|\n|\r/)
    .map((s) => s.trim())
    .filter(Boolean);
}

type LabelVal = { label: string; value: string };

/** `spec_1` + optional `spec_1_label` / `spec_1_value` → `specs` strings (→ ProductAttribute) */
export function buildSpecsFromRow(cells: Map<string, string>): string[] {
  const byLv = new Map<number, { label: string; value: string }>();
  for (const [key, val] of cells) {
    const m = key.match(BULK_ATTR_LABEL_VALUE_RE);
    if (m) {
      const n = Number(m[1]);
      const w = m[2] as 'label' | 'value';
      const o = byLv.get(n) ?? { label: '', value: '' };
      if (w === 'label') {
        o.label = val;
      } else {
        o.value = val;
      }
      byLv.set(n, o);
    }
  }

  const fromPairs: { n: number; s: string }[] = [];
  const skipSpecN = new Set<number>();
  for (const n of [...byLv.keys()].sort((a, b) => a - b)) {
    const { label, value } = byLv.get(n)!;
    const l = String(label).trim();
    const v = String(value).trim();
    if (l && v) {
      fromPairs.push({ n, s: `${l}: ${v}` });
      skipSpecN.add(n);
    } else if (!l && v) {
      fromPairs.push({ n, s: v });
      skipSpecN.add(n);
    }
  }

  const fromSingles: string[] = [];
  const singleCols = new Map<number, string>();
  for (const [key, val] of cells) {
    const m = key.match(BULK_ATTR_SPEC_RE);
    if (m) {
      singleCols.set(Number(m[1]), val);
    }
  }
  for (const n of [...singleCols.keys()].sort((a, b) => a - b)) {
    if (skipSpecN.has(n)) {
      continue;
    }
    for (const line of linesFromText(singleCols.get(n) || '')) {
      fromSingles.push(line);
    }
  }

  return [...fromPairs.map((x) => x.s), ...fromSingles];
}

export function buildPspecsFromRow(cells: Map<string, string>): LabelVal[] {
  const byI = new Map<number, { label: string; value: string }>();
  for (const [key, val] of cells) {
    const m = key.match(BULK_PSPEC_LABEL_VALUE_RE);
    if (m) {
      const n = Number(m[1]);
      const w = m[2] as 'label' | 'value';
      const o = byI.get(n) ?? { label: '', value: '' };
      if (w === 'label') {
        o.label = val;
      } else {
        o.value = val;
      }
      byI.set(n, o);
    }
  }
  const out: LabelVal[] = [];
  for (const n of [...byI.keys()].sort((a, b) => a - b)) {
    const { label, value } = byI.get(n)!;
    const l = String(label).trim();
    const v = String(value).trim();
    if (l && v) {
      out.push({ label: l, value: v });
    }
  }
  return out;
}

export function buildKeyFeaturesFromRow(cells: Map<string, string>): string[] {
  const byI = new Map<number, string>();
  for (const [key, val] of cells) {
    const m = key.match(BULK_KEY_FEATURE_RE);
    if (m) {
      byI.set(Number(m[1]), val);
    }
  }
  return [...byI.keys()]
    .sort((a, b) => a - b)
    .map((n) => String(byI.get(n) || '').trim())
    .filter(Boolean);
}

export type FeatureDetailPart = {
  order: number;
  title?: string;
  description?: string;
  mode?: 'imageText' | 'imageOnly';
};

export function buildFeatureDetailsFromRow(cells: Map<string, string>): FeatureDetailPart[] {
  const byI = new Map<
    number,
    { title: string; description: string; modeRaw: string }
  >();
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
