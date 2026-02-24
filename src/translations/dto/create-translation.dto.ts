import { IsString, IsOptional } from 'class-validator';

export class CreateTranslationDto {
  @IsString()
  key: string;

  @IsString()
  en: string;

  @IsOptional()
  @IsString()
  ar?: string;

  @IsOptional()
  @IsString()
  section?: string;
}
