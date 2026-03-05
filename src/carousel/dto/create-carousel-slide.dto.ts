import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsBoolean,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCarouselSlideDto {
  @IsOptional()
  @IsString()
  title?: string | null;

  @IsOptional()
  @IsString()
  titleAr?: string | null;

  @IsOptional()
  @IsString()
  subTitle?: string | null;

  @IsOptional()
  @IsString()
  subTitleAr?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  descriptionAr?: string | null;

  @IsOptional()
  @IsString()
  primaryCtaText?: string;

  @IsOptional()
  @IsString()
  primaryCtaTextAr?: string;

  @IsOptional()
  @IsString()
  primaryCtaLink?: string;

  @IsOptional()
  @IsString()
  secondaryCtaText?: string;

  @IsOptional()
  @IsString()
  secondaryCtaTextAr?: string;

  @IsOptional()
  @IsString()
  secondaryCtaLink?: string;

  @IsOptional()
  @IsEnum(['image', 'video'])
  mediaType?: 'image' | 'video';

  @IsString()
  mediaUrl: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;
}
