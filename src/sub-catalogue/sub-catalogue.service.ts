import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CatalogueMediaType } from '@prisma/client';
import { CreateSubCatalogueDto } from './dto/create-sub-catalogue.dto';
import { UpdateSubCatalogueDto } from './dto/update-sub-catalogue.dto';

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

@Injectable()
export class SubCatalogueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getPaginatedForManagement(query: {
    search?: string;
    status?: string;
    catalogueId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.catalogueId?.trim()) {
      where.catalogueId = query.catalogueId.trim();
    }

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
      this.prisma.subCatalogueItem.findMany({
        where,
        orderBy: [{ catalogueId: 'asc' }, { displayOrder: 'asc' }],
        skip,
        take: limit,
        include: {
          catalogue: { select: { id: true, title: true, titleAr: true } },
          createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
          updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.subCatalogueItem.count({ where }),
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

  async create(dto: CreateSubCatalogueDto, actor?: AuditUser) {
    const catalogue = await this.prisma.catalogueItem.findUnique({
      where: { id: dto.catalogueId },
    });
    if (!catalogue) {
      throw new BadRequestException('Parent catalogue not found');
    }

    const count = await this.prisma.subCatalogueItem.count({
      where: { catalogueId: dto.catalogueId },
    });
    const displayOrder = dto.displayOrder ?? count;
    const mediaType =
      dto.mediaType === 'video' ? CatalogueMediaType.VIDEO : CatalogueMediaType.IMAGE;

    const item = await this.prisma.subCatalogueItem.create({
      data: {
        catalogueId: dto.catalogueId,
        title: dto.title,
        titleAr: dto.titleAr ?? null,
        description: dto.description ?? null,
        descriptionAr: dto.descriptionAr ?? null,
        coverImage: dto.coverImage,
        mediaType,
        displayOrder,
        isActive: dto.isActive ?? true,
        createdById: actor?.id,
        updatedById: actor?.id,
      },
      include: {
        catalogue: { select: { id: true, title: true, titleAr: true } },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'sub_catalogue',
        entityId: item.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: item.title,
      });
    }
    return this.toManagementResponse(item);
  }

  async update(id: string, dto: UpdateSubCatalogueDto, actor?: AuditUser) {
    const existing = await this.prisma.subCatalogueItem.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Sub catalogue item not found');
    }

    if (dto.catalogueId) {
      const catalogue = await this.prisma.catalogueItem.findUnique({
        where: { id: dto.catalogueId },
      });
      if (!catalogue) {
        throw new BadRequestException('Parent catalogue not found');
      }
    }

    const mediaType =
      dto.mediaType !== undefined
        ? dto.mediaType === 'video'
          ? CatalogueMediaType.VIDEO
          : CatalogueMediaType.IMAGE
        : undefined;

    const item = await this.prisma.subCatalogueItem.update({
      where: { id },
      data: {
        ...(dto.catalogueId !== undefined && { catalogueId: dto.catalogueId }),
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.titleAr !== undefined && { titleAr: dto.titleAr }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.descriptionAr !== undefined && { descriptionAr: dto.descriptionAr }),
        ...(dto.coverImage !== undefined && { coverImage: dto.coverImage }),
        ...(mediaType !== undefined && { mediaType }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: {
        catalogue: { select: { id: true, title: true, titleAr: true } },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'sub_catalogue',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: item.title,
      });
    }
    return this.toManagementResponse(item);
  }

  /** Public: get single sub-catalogue by ID (for sub-catalogue detail pages) */
  async getByIdPublic(id: string) {
    const item = await this.prisma.subCatalogueItem.findUnique({
      where: { id },
      include: {
        catalogue: { select: { id: true, title: true, titleAr: true } },
      },
    });

    if (!item) {
      throw new NotFoundException('Sub catalogue item not found');
    }

    if (!item.isActive) {
      throw new NotFoundException('Sub catalogue item not found');
    }

    return {
      id: item.id,
      catalogueId: item.catalogueId,
      parentId: item.catalogueId,
      catalogue: item.catalogue
        ? {
            id: item.catalogue.id,
            title: item.catalogue.title,
            titleAr: item.catalogue.titleAr,
          }
        : null,
      title: item.title,
      titleAr: item.titleAr ?? null,
      description: item.description ?? null,
      descriptionAr: item.descriptionAr ?? null,
      coverImage: item.coverImage,
      mediaType: item.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
    };
  }

  async delete(id: string) {
    const existing = await this.prisma.subCatalogueItem.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Sub catalogue item not found');
    }

    await this.prisma.subCatalogueItem.delete({
      where: { id },
    });

    return { message: 'Sub catalogue item deleted' };
  }

  private toManagementResponse(row: {
    id: string;
    catalogueId: string;
    title: string;
    titleAr: string | null;
    description: string | null;
    descriptionAr: string | null;
    coverImage: string;
    mediaType: CatalogueMediaType;
    displayOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    catalogue?: { id: string; title: string; titleAr: string | null };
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
      catalogueId: row.catalogueId,
      catalogue: row.catalogue ? { id: row.catalogue.id, title: row.catalogue.title, titleAr: row.catalogue.titleAr } : null,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
      displayOrder: row.displayOrder,
      isActive: row.isActive,
      createdBy,
      updatedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
