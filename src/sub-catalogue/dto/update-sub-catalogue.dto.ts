import { PartialType } from '@nestjs/mapped-types';
import { CreateSubCatalogueDto } from './create-sub-catalogue.dto';

export class UpdateSubCatalogueDto extends PartialType(CreateSubCatalogueDto) {}
