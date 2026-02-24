import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [
      totalProducts,
      totalCategories,
      totalOrders,
      pendingReviews,
      publishedProducts,
      draftProducts,
    ] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.category.count({ where: { isActive: true } }),
      this.prisma.order.count(),
      this.prisma.review.count({ where: { status: 'PENDING' } }),
      this.prisma.product.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.product.count({ where: { status: 'DRAFT' } }),
    ]);

    const recentActivity = await this.prisma.product.findMany({
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: {
        catalogue: {
          select: {
            title: true,
          },
        },
      },
    });

    return {
      stats: {
        totalProducts,
        totalCategories,
        totalOrders,
        pendingReviews,
        publishedProducts,
        draftProducts,
      },
      recentActivity,
    };
  }
}
