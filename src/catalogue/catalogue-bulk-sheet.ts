import { CreateCatalogueDto } from './dto/create-catalogue.dto';

/** Used when the sheet has no `cover_image` (API still requires a URL). */
export const CATALOGUE_BULK_DEFAULT_COVER_IMAGE =
  'https://placehold.co/1200x800/e2e8f0/1e293b?text=Catalogue';

function getCell(cells: Map<string, string>, key: string): string {
  return (cells.get(key) || '').trim();
}

function parseOptionalBool(s: string): boolean | undefined {
  const t = s.trim().toLowerCase();
  if (!t) return undefined;
  if (['1', 'y', 'yes', 'true'].includes(t)) return true;
  if (['0', 'n', 'no', 'false'].includes(t)) return false;
  return undefined;
}

/**
 * First row = headers. Required: **title**. Recommended: **cover_image** (URL);
 * if omitted, a default placeholder image URL is used.
 * Optional: title_ar, description, description_ar, media_type (image|video), display_order, is_active.
 */
export function rowToCreateCatalogueDto(
  cells: Map<string, string>,
): { ok: true; dto: CreateCatalogueDto } | { ok: false; error: string } {
  const title = getCell(cells, 'title');
  if (!title) {
    return { ok: false, error: 'title is required' };
  }
  const coverImage =
    getCell(cells, 'cover_image') || getCell(cells, 'media_url') || CATALOGUE_BULK_DEFAULT_COVER_IMAGE;
  const mediaTypeRaw = getCell(cells, 'media_type').toLowerCase();
  const mediaType: 'image' | 'video' =
    mediaTypeRaw === 'video' ? 'video' : 'image';
  const orderStr = getCell(cells, 'display_order');
  let displayOrder: number | undefined;
  if (orderStr) {
    const n = Number.parseInt(orderStr, 10);
    if (Number.isNaN(n) || n < 0) {
      return { ok: false, error: 'display_order must be a non-negative integer' };
    }
    displayOrder = n;
  }
  const isA = parseOptionalBool(getCell(cells, 'is_active'));
  const dto: CreateCatalogueDto = {
    title,
    titleAr: getCell(cells, 'title_ar') || undefined,
    description: getCell(cells, 'description') || undefined,
    descriptionAr: getCell(cells, 'description_ar') || undefined,
    coverImage,
    mediaType,
    displayOrder,
    isActive: isA !== undefined ? isA : true,
  };
  return { ok: true, dto };
}
