import {
  IsString,
  IsOptional,
  IsIn,
  Matches,
  ValidateIf,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

const HEX_COLOR = /^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?$/;

export class WhyChooseFeatureDto {
  @IsString()
  icon: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  titleAr?: string | null;

  @IsOptional()
  @IsString()
  descriptionAr?: string | null;
}

export class StoreWorkingHoursDto {
  @IsOptional()
  @IsString()
  monday?: string;

  @IsOptional()
  @IsString()
  tuesday?: string;

  @IsOptional()
  @IsString()
  wednesday?: string;

  @IsOptional()
  @IsString()
  thursday?: string;

  @IsOptional()
  @IsString()
  friday?: string;

  @IsOptional()
  @IsString()
  saturday?: string;

  @IsOptional()
  @IsString()
  sunday?: string;
}

export class StoreDto {
  @IsString()
  brandName: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;

  @IsString()
  locationName: string;

  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  directionsLink?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => StoreWorkingHoursDto)
  workingHours?: StoreWorkingHoursDto;
}

export class SocialMediaDto {
  @IsOptional()
  @IsString()
  facebook?: string | null;

  @IsOptional()
  @IsString()
  linkedin?: string | null;

  @IsOptional()
  @IsString()
  twitter?: string | null;
}

export class UpdateBrandingDto {
  @IsOptional()
  @IsString()
  logo?: string | null;

  @IsOptional()
  @IsString()
  brochure?: string | null;

  @IsOptional()
  @IsString()
  contactAddress?: string | null;

  /** @deprecated Use contactAddress. Accepted for backward compatibility. */
  @IsOptional()
  @IsString()
  address?: string | null;

  @IsOptional()
  @IsString()
  contactPhone?: string | null;

  @IsOptional()
  @IsString()
  contactEmail?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => SocialMediaDto)
  socialMedia?: SocialMediaDto | null;

  @IsOptional()
  @IsIn(['image', 'solid', 'gradient'])
  navbarBackgroundType?: 'image' | 'solid' | 'gradient';

  @IsOptional()
  @IsString()
  navbarBackgroundImage?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v != null && v !== '')
  @IsString()
  @Matches(HEX_COLOR, { message: 'navbarBackgroundSolid must be a valid hex color (e.g. #fff or #ffffff)' })
  navbarBackgroundSolid?: string | null;

  @IsOptional()
  @IsString()
  navbarBackgroundGradient?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v != null && v !== '')
  @IsString()
  @Matches(HEX_COLOR, { message: 'navbarIconColor must be a valid hex color (e.g. #fff or #ffffff)' })
  navbarIconColor?: string | null;

  @IsOptional()
  @IsString()
  whyChooseTitle?: string | null;

  @IsOptional()
  @IsString()
  whyChooseTitleAr?: string | null;

  @IsOptional()
  @IsString()
  whyChooseSubtitle?: string | null;

  @IsOptional()
  @IsString()
  whyChooseSubtitleAr?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(4, { message: 'whyChooseFeatures must contain exactly 4 items' })
  @ArrayMaxSize(4, { message: 'whyChooseFeatures must contain exactly 4 items' })
  @ValidateNested({ each: true })
  @Type(() => WhyChooseFeatureDto)
  whyChooseFeatures?: WhyChooseFeatureDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StoreDto)
  stores?: StoreDto[] | null;
}
