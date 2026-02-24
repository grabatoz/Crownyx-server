import { IsArray, IsString } from 'class-validator';

export class ReorderCarouselSlidesDto {
  @IsArray()
  @IsString({ each: true })
  orderedIds: string[];
}
