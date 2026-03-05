/**
 * Single carousel slide as returned by GET /carousel/slides.
 * All fields are always present. Arabic/CTA fields are null when not set.
 */
export class SlideResponseDto {
  id: string;
  title: string | null;
  titleAr: string | null;
  subTitle: string | null;
  subTitleAr: string | null;
  description: string | null;
  descriptionAr: string | null;
  primaryCtaText: string | null;
  primaryCtaTextAr: string | null;
  primaryCtaLink: string | null;
  secondaryCtaText: string | null;
  secondaryCtaTextAr: string | null;
  secondaryCtaLink: string | null;
  mediaType: 'image' | 'video';
  mediaUrl: string;
}
