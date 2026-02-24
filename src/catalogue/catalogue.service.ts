import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CatalogueMediaType } from '@prisma/client';
import { CreateCatalogueDto } from './dto/create-catalogue.dto';
import { UpdateCatalogueDto } from './dto/update-catalogue.dto';

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

@Injectable()
export class CatalogueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Returns all active catalogue items ordered by displayOrder (public).
   */
  async getActiveItems() {
    const items = await this.prisma.catalogueItem.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });

    return items.map((item) => this.toPublicResponse(item));
  }

  /**
   * Returns a single catalogue item by ID (public).
   */
  async getById(id: string) {
    const item = await this.prisma.catalogueItem.findUnique({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException('Catalogue item not found');
    }

    return this.toPublicResponse(item);
  }

  /**
   * Returns catalogue items for CMS with optional search, filters, and pagination.
   * Query params: search, status (active|inactive|all), page, limit.
   * Response: { data: items[], meta: { total, page, limit, totalPages } }.
   */
  async getPaginatedForManagement(query: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.search?.trim()) {
      const term = query.search.trim().toLowerCase();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { titleAr: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { descriptionAr: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (query.status && query.status !== 'all') {
      where.isActive = query.status === 'active';
    }

    const [rows, total] = await Promise.all([
      this.prisma.catalogueItem.findMany({
        where,
        orderBy: { displayOrder: 'asc' },
        skip,
        take: limit,
        include: {
          _count: { select: { products: true } },
          createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
          updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.catalogueItem.count({ where }),
    ]);

    const data = rows.map((row) => this.toManagementResponse(row));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  /**
   * Returns all catalogue items for CMS management (no pagination). Kept for reorder response.
   */
  async getAllForManagement() {
    const rows = await this.prisma.catalogueItem.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });

    return rows.map((row) => this.toManagementResponse(row));
  }

  async create(dto: CreateCatalogueDto, actor?: AuditUser) {
    const count = await this.prisma.catalogueItem.count();
    const displayOrder = dto.displayOrder ?? count;
    const mediaType =
      dto.mediaType === 'video' ? CatalogueMediaType.VIDEO : CatalogueMediaType.IMAGE;

    const item = await this.prisma.catalogueItem.create({
      data: {
        title: dto.title,
        titleAr: dto.titleAr ?? null,
        description: dto.description ?? null,
        descriptionAr: dto.descriptionAr ?? null,
        coverImage: dto.coverImage,
        mediaType,
        ctaLink: dto.ctaLink,
        displayOrder,
        isActive: dto.isActive ?? true,
        createdById: actor?.id,
        updatedById: actor?.id,
      },
      include: {
        _count: { select: { products: true } },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'catalogue',
        entityId: item.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: item.title,
      });
    }
    return this.toManagementResponse(item);
  }

  async update(id: string, dto: UpdateCatalogueDto, actor?: AuditUser) {
    const existing = await this.prisma.catalogueItem.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Catalogue item not found');
    }

    const mediaType =
      dto.mediaType !== undefined
        ? dto.mediaType === 'video'
          ? CatalogueMediaType.VIDEO
          : CatalogueMediaType.IMAGE
        : undefined;

    const item = await this.prisma.catalogueItem.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.titleAr !== undefined && { titleAr: dto.titleAr }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.descriptionAr !== undefined && { descriptionAr: dto.descriptionAr }),
        ...(dto.coverImage !== undefined && { coverImage: dto.coverImage }),
        ...(mediaType !== undefined && { mediaType }),
        ...(dto.ctaLink !== undefined && { ctaLink: dto.ctaLink }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: {
        _count: { select: { products: true } },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'catalogue',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: item.title,
      });
    }
    return this.toManagementResponse(item);
  }

  async delete(id: string) {
    const existing = await this.prisma.catalogueItem.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Catalogue item not found');
    }

    // Block deletion if catalogue still has linked products
    const productCount = await this.prisma.product.count({
      where: { catalogueId: id },
    });

    if (productCount > 0) {
      throw new BadRequestException(
        `Cannot delete catalogue item with ${productCount} linked product(s). Remove or reassign them first.`,
      );
    }

    await this.prisma.catalogueItem.delete({
      where: { id },
    });

    return { message: 'Catalogue item deleted' };
  }

  async reorder(orderedIds: string[]) {
    await this.prisma.$transaction(
      orderedIds.map((id, index) =>
        this.prisma.catalogueItem.update({
          where: { id },
          data: { displayOrder: index },
        }),
      ),
    );

    return this.getAllForManagement();
  }

  private toPublicResponse(row: {
    id: string;
    title: string;
    titleAr: string | null;
    description: string | null;
    descriptionAr: string | null;
    coverImage: string;
    mediaType: CatalogueMediaType;
    ctaLink: string;
  }) {
    return {
      id: row.id,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
      ctaLink: row.ctaLink,
    };
  }

  private toManagementResponse(row: {
    id: string;
    title: string;
    titleAr: string | null;
    description: string | null;
    descriptionAr: string | null;
    coverImage: string;
    mediaType: CatalogueMediaType;
    ctaLink: string;
    displayOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count?: { products: number };
    createdBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
    updatedBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
  }) {
    const createdBy = row.createdBy
      ? { id: row.createdBy.id, email: row.createdBy.email, name: [row.createdBy.firstName, row.createdBy.lastName].filter(Boolean).join(' ') || row.createdBy.email }
      : null;
    const updatedBy = row.updatedBy
      ? { id: row.updatedBy.id, email: row.updatedBy.email, name: [row.updatedBy.firstName, row.updatedBy.lastName].filter(Boolean).join(' ') || row.updatedBy.email }
      : null;
    return {
      id: row.id,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
      ctaLink: row.ctaLink,
      displayOrder: row.displayOrder,
      isActive: row.isActive,
      productCount: row._count?.products ?? 0,
      createdBy,
      updatedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
