import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { CreateCatalogueDto } from './create-catalogue.dto';

export const BULK_IMPORT_MAX_ITEMS = 500;

/**
 * Request body for POST /catalogue/bulk-import.
 * Body format: { "items": [ {...}, {...} ] }
 * Or raw array: [ {...}, {...} ] when using the array wrapper.
 */
export class BulkImportCatalogueDto {
  @IsArray()
  @ArrayMaxSize(BULK_IMPORT_MAX_ITEMS, {
    message: `Cannot import more than ${BULK_IMPORT_MAX_ITEMS} items per request`,
  })
  @ValidateNested({ each: true })
  @Type(() => CreateCatalogueDto)
  items!: CreateCatalogueDto[];
}
