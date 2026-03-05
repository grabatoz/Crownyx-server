import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { ReviewStatus } from '@prisma/client';

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

type ReviewWithProduct = Awaited<
  ReturnType<PrismaService['review']['findFirst']>
> & {
  product: { id: string; name: string } | null;
  createdBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
  updatedBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
};

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private toReviewResponse(row: ReviewWithProduct) {
    const createdBy = row.createdBy
      ? { id: row.createdBy.id, email: row.createdBy.email, name: [row.createdBy.firstName, row.createdBy.lastName].filter(Boolean).join(' ') || row.createdBy.email }
      : null;
    const updatedBy = row.updatedBy
      ? { id: row.updatedBy.id, email: row.updatedBy.email, name: [row.updatedBy.firstName, row.updatedBy.lastName].filter(Boolean).join(' ') || row.updatedBy.email }
      : null;
    return {
      id: row.id,
      productId: row.productId ?? null,
      product: row.product
        ? { id: row.product.id, name: row.product.name }
        : null,
      customerName: row.customerName,
      customerEmail: row.customerEmail ?? null,
      rating: row.rating,
      title: row.title ?? null,
      comment: row.comment ?? null,
      description: row.description ?? null,
      images: row.images ?? [],
      status: row.status,
      createdBy,
      updatedBy,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private readonly includeProduct = {
    product: { select: { id: true, name: true } },
    createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
  } as const;

  async list(query: ListReviewsQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 10));
    const skip = (page - 1) * limit;

    const where: Parameters<PrismaService['review']['findMany']>[0]['where'] =
      {};

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { customerName: { contains: term, mode: 'insensitive' } },
        { title: { contains: term, mode: 'insensitive' } },
        { comment: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (query.status != null) {
      where.status = query.status;
    }

    if (query.rating != null) {
      where.rating = query.rating;
    }

    if (query.productId != null) {
      where.productId = query.productId;
    }

    if (query.dateFrom != null || query.dateTo != null) {
      where.createdAt = {};
      if (query.dateFrom != null) {
        (where.createdAt as { gte?: Date }).gte = new Date(query.dateFrom);
      }
      if (query.dateTo != null) {
        const d = new Date(query.dateTo);
        d.setUTCHours(23, 59, 59, 999);
        (where.createdAt as { lte?: Date }).lte = d;
      }
    }

    const [rows, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: this.includeProduct,
      }),
      this.prisma.review.count({ where }),
    ]);

    const data = rows.map((r) => this.toReviewResponse(r as ReviewWithProduct));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      data,
      meta: { total, page, limit, totalPages },
    };
  }

  /**
   * Public: approved reviews for landing page. No auth.
   * Optional limit (default 12) and productId filter.
   */
  async getPublicReviews(limit?: number, productId?: string) {
    const take = Math.min(100, Math.max(1, limit ?? 12));
    const rows = await this.prisma.review.findMany({
      where: {
        status: ReviewStatus.APPROVED,
        ...(productId != null && { productId }),
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: this.includeProduct,
    });
    const data = rows.map((r) => this.toReviewResponse(r as ReviewWithProduct));
    return { data };
  }

  async getOne(id: string) {
    const row = await this.prisma.review.findUnique({
      where: { id },
      include: this.includeProduct,
    });
    if (!row) {
      throw new NotFoundException('Review not found');
    }
    return this.toReviewResponse(row as ReviewWithProduct);
  }

  async create(dto: CreateReviewDto, actor?: AuditUser) {
    if (dto.productId != null) {
      const product = await this.prisma.product.findUnique({
        where: { id: dto.productId },
      });
      if (!product) {
        throw new BadRequestException('Product not found');
      }
    }

    const reviewBody = dto.description ?? dto.comment;
    const row = await this.prisma.review.create({
      data: {
        productId: dto.productId ?? undefined,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail ?? undefined,
        rating: dto.rating,
        title: dto.title ?? undefined,
        comment: reviewBody ?? undefined,
        description: reviewBody ?? undefined,
        images: dto.images ?? [],
        status: dto.status ?? ReviewStatus.PENDING,
        createdById: actor?.id,
        updatedById: actor?.id,
      },
      include: this.includeProduct,
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'review',
        entityId: row.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: row.title ?? `Review by ${row.customerName}`,
      });
    }
    return this.toReviewResponse(row as ReviewWithProduct);
  }

  async update(id: string, dto: UpdateReviewDto, actor?: AuditUser) {
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Review not found');
    }

    if (dto.productId !== undefined && dto.productId != null) {
      const product = await this.prisma.product.findUnique({
        where: { id: dto.productId },
      });
      if (!product) {
        throw new BadRequestException('Product not found');
      }
    }

    const reviewBody =
      dto.description !== undefined
        ? dto.description
        : dto.comment !== undefined
          ? dto.comment
          : undefined;
    const row = await this.prisma.review.update({
      where: { id },
      data: {
        ...(dto.productId !== undefined && { productId: dto.productId ?? null }),
        ...(dto.customerName !== undefined && { customerName: dto.customerName }),
        ...(dto.customerEmail !== undefined && {
          customerEmail: dto.customerEmail ?? null,
        }),
        ...(dto.rating !== undefined && { rating: dto.rating }),
        ...(dto.title !== undefined && { title: dto.title ?? null }),
        ...(reviewBody !== undefined && {
          comment: reviewBody ?? null,
          description: reviewBody ?? null,
        }),
        ...(dto.images !== undefined && { images: dto.images ?? [] }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: this.includeProduct,
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'review',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: row.title ?? `Review by ${row.customerName}`,
      });
    }
    return this.toReviewResponse(row as ReviewWithProduct);
  }

  async approve(id: string, actor?: AuditUser) {
    const row = await this.prisma.review.findUnique({
      where: { id },
      include: this.includeProduct,
    });
    if (!row) {
      throw new NotFoundException('Review not found');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        status: ReviewStatus.APPROVED,
        verified: true,
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: this.includeProduct,
    });

    if (row.productId) {
      await this.updateProductRating(row.productId);
    }
    if (actor?.id) {
      await this.auditService.log({
        entityType: 'review',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: row.title ?? `Review by ${row.customerName}`,
      });
    }
    return this.toReviewResponse(updated as ReviewWithProduct);
  }

  async reject(id: string, actor?: AuditUser) {
    const row = await this.prisma.review.findUnique({
      where: { id },
      include: this.includeProduct,
    });
    if (!row) {
      throw new NotFoundException('Review not found');
    }

    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        status: ReviewStatus.REJECTED,
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: this.includeProduct,
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'review',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: row.title ?? `Review by ${row.customerName}`,
      });
    }
    return this.toReviewResponse(updated as ReviewWithProduct);
  }

  async remove(id: string): Promise<void> {
    const row = await this.prisma.review.findUnique({
      where: { id },
    });
    if (!row) {
      throw new NotFoundException('Review not found');
    }

    await this.prisma.review.delete({ where: { id } });

    if (row.productId) {
      await this.updateProductRating(row.productId);
    }
  }

  private async updateProductRating(productId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { productId, status: ReviewStatus.APPROVED },
    });

    if (reviews.length === 0) {
      await this.prisma.product.update({
        where: { id: productId },
        data: { rating: 0, totalReviews: 0 },
      });
      return;
    }

    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        rating: averageRating,
        totalReviews: reviews.length,
      },
    });
  }
}
