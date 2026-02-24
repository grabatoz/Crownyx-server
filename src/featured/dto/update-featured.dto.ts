import { IsString, IsArray, IsBoolean, IsOptional } from 'class-validator';

export class UpdateFeaturedDto {
  @IsString()
  productId: string;

  @IsArray()
  @IsString({ each: true })
  heroImages: string[];

  @IsString()
  ctaButtonText: string;

  @IsOptional()
  @IsString()
  ctaButtonTextAr?: string;

  @IsString()
  ctaButtonLink: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
