/**
 * Column name normalization (header row in Excel/CSV):
 * - trim, lowercase, collapse spaces and hyphens to a single underscore.
 * Examples: "Name" → "name", "Sub Catalogue" / "sub-catalogue" → "sub_catalogue", "Spec_1" → "spec_1"
 */
export function normalizeBulkHeaderKey(raw: string): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/** Detect catalogue/sub IDs pasted from the CMS (UUID v4) */
export const BULK_CATALOGUE_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Dynamic attribute columns: one cell, "Label: value" or multiline, same rules as `specs` in API */
export const BULK_ATTR_SPEC_RE = /^spec_(\d+)$/;

/** Optional pair: `spec_1_label` + `spec_1_value` → one attribute (takes precedence over `spec_1` for that index) */
export const BULK_ATTR_LABEL_VALUE_RE = /^spec_(\d+)_(label|value)$/;

/** Key feature bullets (order by number) */
export const BULK_KEY_FEATURE_RE = /^key_(\d+)$/;

/**
 * PDP "specifications" table (label / value), not the same as `spec_*` attributes.
 * Use `ps_1_label` + `ps_1_value` for each row of the spec table.
 */
export const BULK_PSPEC_LABEL_VALUE_RE = /^ps_(\d+)_(label|value)$/;

/**
 * Feature detail blocks (images omitted in bulk; image stored as null in DB).
 * `fd_1_title`, `fd_1_description`, optional `fd_1_mode` (imageText | imageOnly)
 */
export const BULK_FEATURE_DETAIL_RE = /^fd_(\d+)_(title|description|mode)$/;

export const BULK_MAX_ROWS = 200;

export const BULK_CORE_HEADERS = new Set([
  'name',
  'sku',
  'price',
  'catalogue',
  'sub_catalogue',
  'discount',
  'brand',
  'tagline',
  'description',
  'detailed_description',
  'status',
  'is_featured',
  'has_detail_page',
  'cta_link',
]);
