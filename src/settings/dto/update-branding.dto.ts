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
}

export class UpdateBrandingDto {
  @IsOptional()
  @IsString()
  logo?: string | null;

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
  whyChooseSubtitle?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(4, { message: 'whyChooseFeatures must contain exactly 4 items' })
  @ArrayMaxSize(4, { message: 'whyChooseFeatures must contain exactly 4 items' })
  @ValidateNested({ each: true })
  @Type(() => WhyChooseFeatureDto)
  whyChooseFeatures?: WhyChooseFeatureDto[];
}
