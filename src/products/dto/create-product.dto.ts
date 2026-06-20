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

class ProductVariationDto {
  @IsString()
  label: string;

  @IsString()
  linkedProductId: string;
}

class ProductModelVariationDto {
  @IsString()
  label: string;

  @IsString()
  linkedProductId: string;
}

class ProductColorVariationDto {
  @IsString()
  color: string;

  @IsOptional()
  @IsString()
  image?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v != null)
  @IsNumber()
  @Min(0)
  price?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;
}

class ProductOsVariationDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  image?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v != null)
  @IsNumber()
  @Min(0)
  price?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;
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

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  canPurchase?: boolean;

  @IsOptional()
  @IsBoolean()
  showStockOut?: boolean;

  @IsOptional()
  @IsBoolean()
  refundable?: boolean;

  @IsOptional()
  @IsBoolean()
  hideFromShop?: boolean;

  @IsOptional()
  @IsString()
  variationLabel?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['BUTTONS', 'CARDS'])
  variationLayout?: string;

  @IsOptional()
  @IsString()
  modelLabel?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['BUTTONS', 'CARDS'])
  modelLayout?: string;

  @IsOptional()
  @IsString()
  @IsIn(['BUTTONS', 'CARDS'])
  colorLayout?: string;

  @IsOptional()
  @IsString()
  @IsIn(['BUTTONS', 'CARDS'])
  osLayout?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariationDto)
  variations?: ProductVariationDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductModelVariationDto)
  models?: ProductModelVariationDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductColorVariationDto)
  colors?: ProductColorVariationDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductOsVariationDto)
  osOptions?: ProductOsVariationDto[];
}
