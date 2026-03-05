import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CarouselMediaType } from '@prisma/client';
import { CarouselResponseDto } from './dto/carousel-response.dto';
import { SlideResponseDto } from './dto/slide-response.dto';
import { CreateCarouselSlideDto } from './dto/create-carousel-slide.dto';
import { UpdateCarouselSlideDto } from './dto/update-carousel-slide.dto';

const BULK_IMPORT_MAX_SLIDES = 100;

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

export interface BulkImportError {
  index: number;
  message: string;
}

export interface BulkImportResult {
  created: number;
  failed: number;
  errors: BulkImportError[];
}

@Injectable()
export class CarouselService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Returns all active carousel slides ordered by displayOrder (public).
   */
  async getSlides(): Promise<CarouselResponseDto> {
    const rows = await this.prisma.carouselSlide.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
    });

    const slides: SlideResponseDto[] = rows.map((row) =>
      this.toSlideResponse(row),
    );

    return { slides };
  }

  /**
   * Returns slides for CMS with optional search, filters, and pagination.
   * Query params: search, mediaType (image|video|all), status (active|inactive|all), page, limit.
   * Response: { data: slides[], meta: { total, page, limit, totalPages } }.
   */
  async getPaginatedForManagement(query: {
    search?: string;
    mediaType?: string;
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
        { subTitle: { contains: term, mode: 'insensitive' } },
        { subTitleAr: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (query.mediaType && query.mediaType !== 'all') {
      where.mediaType =
        query.mediaType === 'video' ? CarouselMediaType.VIDEO : CarouselMediaType.IMAGE;
    }

    if (query.status && query.status !== 'all') {
      where.isActive = query.status === 'active';
    }

    const [rows, total] = await Promise.all([
      this.prisma.carouselSlide.findMany({
        where,
        orderBy: { displayOrder: 'asc' },
        skip,
        take: limit,
        include: {
          createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
          updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.carouselSlide.count({ where }),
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
   * Returns all slides for CMS management (no pagination). Kept for reorder response.
   */
  async getAllForManagement() {
    const rows = await this.prisma.carouselSlide.findMany({
      orderBy: { displayOrder: 'asc' },
    });

    return rows.map((row) => this.toManagementResponse(row));
  }

  async create(dto: CreateCarouselSlideDto, actor?: AuditUser) {
    const count = await this.prisma.carouselSlide.count();
    const displayOrder = dto.displayOrder ?? count;
    const mediaType =
      dto.mediaType === 'video' ? CarouselMediaType.VIDEO : CarouselMediaType.IMAGE;

    const slide = await this.prisma.carouselSlide.create({
      data: {
        title: dto.title ?? null,
        titleAr: dto.titleAr ?? null,
        subTitle: dto.subTitle ?? null,
        subTitleAr: dto.subTitleAr ?? null,
        description: dto.description ?? null,
        descriptionAr: dto.descriptionAr ?? null,
        primaryCtaText: dto.primaryCtaText ?? null,
        primaryCtaTextAr: dto.primaryCtaTextAr ?? null,
        primaryCtaLink: dto.primaryCtaLink ?? null,
        secondaryCtaText: dto.secondaryCtaText ?? null,
        secondaryCtaTextAr: dto.secondaryCtaTextAr ?? null,
        secondaryCtaLink: dto.secondaryCtaLink ?? null,
        mediaType,
        mediaUrl: dto.mediaUrl,
        displayOrder,
        isActive: dto.isActive ?? true,
        createdById: actor?.id,
        updatedById: actor?.id,
      },
      include: {
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'carousel',
        entityId: slide.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: slide.title,
      });
    }
    return this.toManagementResponse(slide);
  }

  /**
   * Bulk create carousel slides. Partial success: continues on validation/creation errors.
   */
  async bulkImport(
    items: CreateCarouselSlideDto[],
    actor?: AuditUser,
  ): Promise<BulkImportResult> {
    if (!Array.isArray(items)) {
      throw new BadRequestException('Request body must be an array of carousel slides');
    }
    if (items.length > BULK_IMPORT_MAX_SLIDES) {
      throw new BadRequestException(
        `Cannot import more than ${BULK_IMPORT_MAX_SLIDES} slides per request`,
      );
    }

    const result: BulkImportResult = { created: 0, failed: 0, errors: [] };
    const baseDisplayOrder = await this.prisma.carouselSlide.count();

    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      const dto = plainToInstance(CreateCarouselSlideDto, raw, {
        enableImplicitConversion: true,
      });

      const validationErrors = await validate(dto);
      if (validationErrors.length > 0) {
        const messages = validationErrors.flatMap((e) =>
          Object.values(e.constraints ?? {}),
        );
        result.failed++;
        result.errors.push({ index: i, message: messages.join('; ') });
        continue;
      }

      try {
        const displayOrder = dto.displayOrder ?? baseDisplayOrder + i;
        const mediaType =
          dto.mediaType === 'video' ? CarouselMediaType.VIDEO : CarouselMediaType.IMAGE;

        await this.prisma.carouselSlide.create({
          data: {
            title: dto.title ?? null,
            titleAr: dto.titleAr ?? null,
            subTitle: dto.subTitle ?? null,
            subTitleAr: dto.subTitleAr ?? null,
            description: dto.description ?? null,
            descriptionAr: dto.descriptionAr ?? null,
            primaryCtaText: dto.primaryCtaText ?? null,
            primaryCtaTextAr: dto.primaryCtaTextAr ?? null,
            primaryCtaLink: dto.primaryCtaLink ?? null,
            secondaryCtaText: dto.secondaryCtaText ?? null,
            secondaryCtaTextAr: dto.secondaryCtaTextAr ?? null,
            secondaryCtaLink: dto.secondaryCtaLink ?? null,
            mediaType,
            mediaUrl: dto.mediaUrl,
            displayOrder,
            isActive: dto.isActive ?? true,
            createdById: actor?.id,
            updatedById: actor?.id,
          },
        });

        if (actor?.id) {
          await this.auditService.log({
            entityType: 'carousel',
            entityId: '(bulk)',
            action: 'CREATED',
            userId: actor.id,
            userEmail: actor.email,
            entityLabel: dto.title ?? 'Slide',
          });
        }

        result.created++;
      } catch (err: any) {
        result.failed++;
        const msg =
          err?.message || err?.meta?.cause || (typeof err === 'string' ? err : 'Unknown error');
        result.errors.push({ index: i, message: String(msg) });
      }
    }

    return result;
  }

  async update(id: string, dto: UpdateCarouselSlideDto, actor?: AuditUser) {
    const existing = await this.prisma.carouselSlide.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Carousel slide not found');
    }

    const mediaType =
      dto.mediaType !== undefined
        ? dto.mediaType === 'image'
          ? CarouselMediaType.IMAGE
          : CarouselMediaType.VIDEO
        : undefined;

    const slide = await this.prisma.carouselSlide.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.titleAr !== undefined && { titleAr: dto.titleAr }),
        ...(dto.subTitle !== undefined && { subTitle: dto.subTitle }),
        ...(dto.subTitleAr !== undefined && { subTitleAr: dto.subTitleAr }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.descriptionAr !== undefined && { descriptionAr: dto.descriptionAr }),
        ...(dto.primaryCtaText !== undefined && { primaryCtaText: dto.primaryCtaText }),
        ...(dto.primaryCtaTextAr !== undefined && { primaryCtaTextAr: dto.primaryCtaTextAr }),
        ...(dto.primaryCtaLink !== undefined && { primaryCtaLink: dto.primaryCtaLink }),
        ...(dto.secondaryCtaText !== undefined && { secondaryCtaText: dto.secondaryCtaText }),
        ...(dto.secondaryCtaTextAr !== undefined && { secondaryCtaTextAr: dto.secondaryCtaTextAr }),
        ...(dto.secondaryCtaLink !== undefined && { secondaryCtaLink: dto.secondaryCtaLink }),
        ...(mediaType !== undefined && { mediaType }),
        ...(dto.mediaUrl !== undefined && { mediaUrl: dto.mediaUrl }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(actor?.id && { updatedById: actor.id }),
      },
      include: {
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'carousel',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: slide.title ?? 'Slide',
      });
    }
    return this.toManagementResponse(slide);
  }

  async delete(id: string) {
    const existing = await this.prisma.carouselSlide.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Carousel slide not found');
    }

    const totalSlides = await this.prisma.carouselSlide.count();
    if (totalSlides <= 1) {
      throw new BadRequestException(
        'Cannot delete the last carousel slide. At least one slide must remain.',
      );
    }

    await this.prisma.carouselSlide.delete({
      where: { id },
    });

    return { message: 'Carousel slide deleted' };
  }

  async reorder(orderedIds: string[]) {
    await this.prisma.$transaction(
      orderedIds.map((id, index) =>
        this.prisma.carouselSlide.update({
          where: { id },
          data: { displayOrder: index },
        }),
      ),
    );

    return this.getAllForManagement();
  }

  private toSlideResponse(row: {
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
    mediaType: CarouselMediaType;
    mediaUrl: string;
  }): SlideResponseDto {
    return {
      id: row.id,
      title: row.title,
      titleAr: row.titleAr ?? null,
      subTitle: row.subTitle ?? null,
      subTitleAr: row.subTitleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      primaryCtaText: row.primaryCtaText ?? null,
      primaryCtaTextAr: row.primaryCtaTextAr ?? null,
      primaryCtaLink: row.primaryCtaLink ?? null,
      secondaryCtaText: row.secondaryCtaText ?? null,
      secondaryCtaTextAr: row.secondaryCtaTextAr ?? null,
      secondaryCtaLink: row.secondaryCtaLink ?? null,
      mediaType: row.mediaType === CarouselMediaType.IMAGE ? 'image' : 'video',
      mediaUrl: row.mediaUrl,
    };
  }

  private toManagementResponse(row: {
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
    mediaType: CarouselMediaType;
    mediaUrl: string;
    displayOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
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
      subTitle: row.subTitle ?? null,
      subTitleAr: row.subTitleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      primaryCtaText: row.primaryCtaText ?? null,
      primaryCtaTextAr: row.primaryCtaTextAr ?? null,
      primaryCtaLink: row.primaryCtaLink ?? null,
      secondaryCtaText: row.secondaryCtaText ?? null,
      secondaryCtaTextAr: row.secondaryCtaTextAr ?? null,
      secondaryCtaLink: row.secondaryCtaLink ?? null,
      mediaType: row.mediaType === CarouselMediaType.IMAGE ? 'image' : 'video',
      mediaUrl: row.mediaUrl,
      displayOrder: row.displayOrder,
      isActive: row.isActive,
      createdBy,
      updatedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
