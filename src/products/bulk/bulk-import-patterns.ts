/**
 * Column name normalization (header row in Excel/CSV):
 * - trim, lowercase, collapse spaces and hyphens to a single underscore.
 * Examples: "Name" → "name", "Sub Catalogue" → "sub_catalogue"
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

/**
 * Feature detail blocks (images omitted in bulk; image stored as null in DB).
 * `fd_1_title`, `fd_1_description`, optional `fd_1_mode` (imageText | imageOnly)
 */
export const BULK_FEATURE_DETAIL_RE = /^fd_(\d+)_(title|description|mode)$/;

export const BULK_MAX_ROWS = 5000;

/** Single-column conventions: attributes (key:value;key:value), key_features (string;string) */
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
  'specifications',
  'specification',
  'spec_table',
  'specs_table',
  'key_features',
]);
