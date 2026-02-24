import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateFeaturedDto } from './dto/update-featured.dto';

@Injectable()
export class FeaturedService {
  constructor(private prisma: PrismaService) {}

  async getFeatured() {
    const featured = await this.prisma.featuredProduct.findFirst({
      where: { isActive: true },
      include: {
        product: {
          include: {
            catalogue: true,
            images: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    return featured;
  }

  async update(updateFeaturedDto: UpdateFeaturedDto) {
    // Check if product exists
    const product = await this.prisma.product.findUnique({
      where: { id: updateFeaturedDto.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Check if featured product already exists
    const existing = await this.prisma.featuredProduct.findUnique({
      where: { productId: updateFeaturedDto.productId },
    });

    if (existing) {
      const updated = await this.prisma.featuredProduct.update({
        where: { productId: updateFeaturedDto.productId },
        data: {
          heroImages: updateFeaturedDto.heroImages,
          ctaButtonText: updateFeaturedDto.ctaButtonText,
          ctaButtonTextAr: updateFeaturedDto.ctaButtonTextAr,
          ctaButtonLink: updateFeaturedDto.ctaButtonLink,
          isActive: updateFeaturedDto.isActive ?? true,
        },
        include: {
          product: {
            include: {
              catalogue: true,
              images: {
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      });

      return updated;
    }

    const featured = await this.prisma.featuredProduct.create({
      data: {
        productId: updateFeaturedDto.productId,
        heroImages: updateFeaturedDto.heroImages,
        ctaButtonText: updateFeaturedDto.ctaButtonText,
        ctaButtonTextAr: updateFeaturedDto.ctaButtonTextAr,
        ctaButtonLink: updateFeaturedDto.ctaButtonLink,
        isActive: updateFeaturedDto.isActive ?? true,
      },
      include: {
        product: {
          include: {
            catalogue: true,
            images: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    return featured;
  }
}
