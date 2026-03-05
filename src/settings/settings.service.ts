import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { UpdateBrandingDto } from './dto/update-branding.dto';

const DEFAULT_WHY_CHOOSE_FEATURES = [
  { icon: 'zap', title: 'Advanced Technology', description: 'Cutting-edge innovation for superior performance.', titleAr: null, descriptionAr: null },
  { icon: 'sparkles', title: 'Premium Quality', description: 'Built with the finest materials and craftsmanship.', titleAr: null, descriptionAr: null },
  { icon: 'shield', title: 'Expert Support', description: '24/7 dedicated customer service and technical assistance.', titleAr: null, descriptionAr: null },
  { icon: 'globe', title: 'Global Warranty', description: 'Comprehensive warranty coverage worldwide.', titleAr: null, descriptionAr: null },
];

const DEFAULT_BRANDING = {
  logo: null as string | null,
  navbarBackgroundType: 'solid' as const,
  navbarBackgroundImage: null as string | null,
  navbarBackgroundSolid: '#ffffff',
  navbarBackgroundGradient: 'linear-gradient(90deg, #ffffff 0%, #f3f4f6 100%)',
  navbarIconColor: '#1f2937',
  whyChooseTitle: 'Why Choose Our Products' as string | null,
  whyChooseTitleAr: null as string | null,
  whyChooseSubtitle: 'Discover what makes our products stand out from the competition.' as string | null,
  whyChooseSubtitleAr: null as string | null,
  whyChooseFeatures: DEFAULT_WHY_CHOOSE_FEATURES,
  brochure: null as string | null,
  contactAddress: null as string | null,
  contactPhone: null as string | null,
  contactEmail: null as string | null,
  socialMedia: null as { facebook: string | null; linkedin: string | null; twitter: string | null } | null,
};

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getSettings() {
    let settings = await this.prisma.siteSettings.findFirst();

    if (!settings) {
      // Create default settings if none exist
      settings = await this.prisma.siteSettings.create({
        data: {
          siteName: 'Crown Excel Trading',
          currency: 'AED',
          defaultLanguage: 'en',
        },
      });
    }

    return settings;
  }

  async update(updateSettingsDto: UpdateSettingsDto) {
    let settings = await this.prisma.siteSettings.findFirst();

    const data: any = { ...updateSettingsDto };

    // Handle social links separately
    if (updateSettingsDto.socialLinks) {
      data.facebook = updateSettingsDto.socialLinks.facebook;
      data.instagram = updateSettingsDto.socialLinks.instagram;
      data.twitter = updateSettingsDto.socialLinks.twitter;
      data.linkedin = updateSettingsDto.socialLinks.linkedin;
      delete data.socialLinks;
    }

    if (settings) {
      settings = await this.prisma.siteSettings.update({
        where: { id: settings.id },
        data,
      });
    } else {
      settings = await this.prisma.siteSettings.create({
        data: {
          ...data,
          siteName: data.siteName || 'Crown Excel Trading',
          currency: data.currency || 'AED',
          defaultLanguage: data.defaultLanguage || 'en',
        },
      });
    }

    return settings;
  }

  async getBranding() {
    let settings = await this.prisma.siteSettings.findFirst();

    if (!settings) {
      settings = await this.prisma.siteSettings.create({
        data: {
          siteName: 'Crown Excel Trading',
          currency: 'AED',
          defaultLanguage: 'en',
        },
      });
    }

    const rawFeatures = settings.whyChooseFeatures as unknown;
    const whyChooseFeatures =
      Array.isArray(rawFeatures) && rawFeatures.length === 4
        ? rawFeatures.map((f: { icon?: unknown; title?: unknown; description?: unknown; titleAr?: unknown; descriptionAr?: unknown }) => ({
            icon: typeof f?.icon === 'string' ? f.icon : '',
            title: typeof f?.title === 'string' ? f.title : '',
            description: typeof f?.description === 'string' ? f.description : '',
            titleAr: typeof f?.titleAr === 'string' ? f.titleAr : null,
            descriptionAr: typeof f?.descriptionAr === 'string' ? f.descriptionAr : null,
          }))
        : DEFAULT_BRANDING.whyChooseFeatures;

    return {
      logo: settings.logo ?? DEFAULT_BRANDING.logo,
      navbarBackgroundType:
        (settings.navbarBackgroundType as 'image' | 'solid' | 'gradient') ??
        DEFAULT_BRANDING.navbarBackgroundType,
      navbarBackgroundImage:
        settings.navbarBackgroundImage ?? DEFAULT_BRANDING.navbarBackgroundImage,
      navbarBackgroundSolid:
        settings.navbarBackgroundSolid ?? DEFAULT_BRANDING.navbarBackgroundSolid,
      navbarBackgroundGradient:
        settings.navbarBackgroundGradient ?? DEFAULT_BRANDING.navbarBackgroundGradient,
      navbarIconColor: settings.navbarIconColor ?? DEFAULT_BRANDING.navbarIconColor,
      whyChooseTitle: settings.whyChooseTitle ?? DEFAULT_BRANDING.whyChooseTitle,
      whyChooseTitleAr: settings.whyChooseTitleAr ?? DEFAULT_BRANDING.whyChooseTitleAr,
      whyChooseSubtitle: settings.whyChooseSubtitle ?? DEFAULT_BRANDING.whyChooseSubtitle,
      whyChooseSubtitleAr: settings.whyChooseSubtitleAr ?? DEFAULT_BRANDING.whyChooseSubtitleAr,
      whyChooseFeatures,
      brochure: settings.brochure ?? DEFAULT_BRANDING.brochure,
      contactAddress: settings.address ?? DEFAULT_BRANDING.contactAddress,
      contactPhone: settings.contactPhone ?? DEFAULT_BRANDING.contactPhone,
      contactEmail: settings.contactEmail ?? DEFAULT_BRANDING.contactEmail,
      socialMedia:
        (settings.facebook ?? '').trim() !== '' ||
        (settings.linkedin ?? '').trim() !== '' ||
        (settings.twitter ?? '').trim() !== ''
          ? {
              facebook: (settings.facebook ?? '').trim() || null,
              linkedin: (settings.linkedin ?? '').trim() || null,
              twitter: (settings.twitter ?? '').trim() || null,
            }
          : DEFAULT_BRANDING.socialMedia,
      stores:
        Array.isArray(settings.stores) && settings.stores.length > 0
          ? (settings.stores as unknown[])
          : null,
    };
  }

  async updateBranding(dto: UpdateBrandingDto) {
    let settings = await this.prisma.siteSettings.findFirst();

    if (!settings) {
      settings = await this.prisma.siteSettings.create({
        data: {
          siteName: 'Crown Excel Trading',
          currency: 'AED',
          defaultLanguage: 'en',
        },
      });
    }

    const data: Record<string, unknown> = {};
    if (dto.logo !== undefined) data.logo = dto.logo;
    if (dto.brochure !== undefined) data.brochure = dto.brochure === '' ? null : dto.brochure;
    const contactAddr = dto.contactAddress ?? dto.address;
    if (contactAddr !== undefined) data.address = contactAddr === '' ? null : contactAddr;
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone === '' ? null : dto.contactPhone;
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail === '' ? null : dto.contactEmail;
    if (dto.socialMedia !== undefined) {
      const sm = dto.socialMedia;
      const v = (x: string | null | undefined) => (x === '' || x == null ? null : x);
      data.facebook = sm == null ? null : v(sm.facebook);
      data.linkedin = sm == null ? null : v(sm.linkedin);
      data.twitter = sm == null ? null : v(sm.twitter);
    }
    if (dto.navbarBackgroundType !== undefined)
      data.navbarBackgroundType = dto.navbarBackgroundType;
    if (dto.navbarBackgroundImage !== undefined)
      data.navbarBackgroundImage = dto.navbarBackgroundImage;
    if (dto.navbarBackgroundSolid !== undefined)
      data.navbarBackgroundSolid = dto.navbarBackgroundSolid;
    if (dto.navbarBackgroundGradient !== undefined)
      data.navbarBackgroundGradient = dto.navbarBackgroundGradient;
    if (dto.navbarIconColor !== undefined) data.navbarIconColor = dto.navbarIconColor;
    if (dto.whyChooseTitle !== undefined) data.whyChooseTitle = dto.whyChooseTitle;
    if (dto.whyChooseTitleAr !== undefined) data.whyChooseTitleAr = dto.whyChooseTitleAr;
    if (dto.whyChooseSubtitle !== undefined) data.whyChooseSubtitle = dto.whyChooseSubtitle;
    if (dto.whyChooseSubtitleAr !== undefined) data.whyChooseSubtitleAr = dto.whyChooseSubtitleAr;
    if (dto.whyChooseFeatures !== undefined)
      data.whyChooseFeatures = dto.whyChooseFeatures as object;
    if (dto.stores !== undefined) data.stores = dto.stores as object;

    await this.prisma.siteSettings.update({
      where: { id: settings.id },
      data,
    });

    return this.getBranding();
  }
}
