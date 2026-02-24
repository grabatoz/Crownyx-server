import { SlideResponseDto } from './slide-response.dto';

/**
 * Response shape for GET /carousel/slides.
 * Contract: { slides: SlideResponseDto[] }
 */
export class CarouselResponseDto {
  slides: SlideResponseDto[];
}
