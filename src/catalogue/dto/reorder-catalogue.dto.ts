import { IsArray, IsString } from 'class-validator';

export class ReorderCatalogueDto {
  @IsArray()
  @IsString({ each: true })
  orderedIds: string[];
}
