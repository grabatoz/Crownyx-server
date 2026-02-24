/**
 * Slide object as consumed by the frontend (hero carousel).
 * mediaType is normalized to "image" | "video"; subTitle accepts subtitle (camelCase).
 */
export interface CarouselSlideDto {
  id?: string;
  title: string;
  subTitle?: string;
  description?: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
}

export interface CarouselResponse {
  slides: CarouselSlideDto[];
}
