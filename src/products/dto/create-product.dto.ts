import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsIn,
  ValidateNested,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';
import { IsCatalogueOrSubCatalogue } from '../../common/validators/catalogue-or-sub-catalogue.validator';
import { Type } from 'class-transformer';

class FeatureDetailDto {
  @IsOptional()
  @IsIn(['imageText', 'imageOnly'], {
    message: 'mode must be "imageText" or "imageOnly"',
  })
  mode?: 'imageText' | 'imageOnly';

  @IsOptional()
  @IsString()
  title?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsString()
  image: string;

  @IsOptional()
  @IsNumber()
  order?: number;
}

class SpecificationDto {
  @IsString()
  label: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsNumber()
  order?: number;
}

export class CreateProductDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  detailedDescription?: string;

  @IsString()
  sku: string;

  @IsOptional()
  @ValidateIf((_, v) => v != null)
  @IsNumber()
  @Min(0)
  price?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discount?: number;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  @IsCatalogueOrSubCatalogue()
  catalogueId?: string;

  @IsOptional()
  @IsString()
  subCatalogueId?: string;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsBoolean()
  hasDetailPage?: boolean;

  @IsOptional()
  @IsString()
  ctaLink?: string | null;

  @IsOptional()
  @IsString()
  status?: 'DRAFT' | 'PUBLISHED' | 'COMING_SOON';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  specs?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FeatureDetailDto)
  featureDetails?: FeatureDetailDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecificationDto)
  specifications?: SpecificationDto[];

  /** Key features: array of strings (e.g. ["ANSI Z89.1 certified", "UV resistant"]) */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyFeatures?: string[];
}
