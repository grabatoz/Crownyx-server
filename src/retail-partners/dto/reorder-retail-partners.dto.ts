import { IsArray, IsString } from 'class-validator';

export class ReorderRetailPartnersDto {
  @IsArray()
  @IsString({ each: true })
  orderedIds: string[];
}
