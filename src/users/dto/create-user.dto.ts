import {
  IsString,
  IsEmail,
  MinLength,
  IsOptional,
  IsIn,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';

export const API_ROLES = ['admin', 'editor', 'viewer'] as const;
export type ApiRole = (typeof API_ROLES)[number];

export class CreateUserDto {
  @IsString()
  @MinLength(1, { message: 'name must not be empty' })
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6, { message: 'password must be at least 6 characters' })
  password: string;

  @IsOptional()
  @IsIn(API_ROLES)
  role?: ApiRole;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  active?: boolean;
}
