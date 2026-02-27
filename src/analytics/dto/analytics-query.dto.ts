import { IsOptional, IsString, Matches, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;

export class AnalyticsQueryDto {
  @IsOptional()
  @IsString()
  @Matches(YYYY_MM_DD, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @IsOptional()
  @IsString()
  @Matches(YYYY_MM_DD, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}

export class AnalyticsDateRangeDto {
  @IsOptional()
  @IsString()
  @Matches(YYYY_MM_DD, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @IsOptional()
  @IsString()
  @Matches(YYYY_MM_DD, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;
}
