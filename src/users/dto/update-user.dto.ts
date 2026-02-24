import {
  IsString,
  IsEmail,
  MinLength,
  IsOptional,
  IsIn,
  ValidateIf,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { API_ROLES, ApiRole } from './create-user.dto';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'name must not be empty' })
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @ValidateIf((_o, v) => v != null && v !== '')
  @MinLength(6, { message: 'password must be at least 6 characters when provided' })
  password?: string;

  @IsOptional()
  @IsIn(API_ROLES)
  role?: ApiRole;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  active?: boolean;
}
