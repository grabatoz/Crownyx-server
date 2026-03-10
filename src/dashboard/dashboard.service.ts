import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [products, reviews, carousel, catalogue] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.review.count(),
      this.prisma.carouselSlide.count(),
      this.prisma.catalogueItem.count(),
    ]);

    return {
      data: {
        products,
        reviews,
        carousel,
        catalogue,
      },
    };
  }
}
