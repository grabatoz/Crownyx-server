import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsBoolean,
  IsUrl,
  Matches,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export class CreateRetailPartnerDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(2048)
  logoUrl: string;

  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'linkUrl must be a valid http(s) URL' },
  )
  @MaxLength(2048)
  linkUrl: string;

  @IsOptional()
  @Matches(HEX_COLOR, {
    message: 'backgroundColor must be a valid hex color (e.g. #ffffff)',
  })
  backgroundColor?: string;

  @IsOptional()
  @IsEnum(['contain', 'cover'])
  logoFit?: 'contain' | 'cover';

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
