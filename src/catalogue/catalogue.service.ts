import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CatalogueMediaType } from '@prisma/client';
import { CreateCatalogueDto } from './dto/create-catalogue.dto';
import { UpdateCatalogueDto } from './dto/update-catalogue.dto';
import { BULK_IMPORT_MAX_ITEMS } from './dto/bulk-import-catalogue.dto';
import { parseFirstSheetToRows } from '../products/bulk/parse-bulk-xlsx';
import { rowToCreateCatalogueDto } from './catalogue-bulk-sheet';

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

/** Result for spreadsheet (Excel/CSV) import — errors reference sheet row numbers (1-based). */
export interface CatalogueSheetBulkResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

@Injectable()
export class CatalogueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Returns active catalogue items for landing page.
   * - Without parentId: top-level catalogues with non-empty cover and products (direct or in sub-catalogues)
   * - With parentId: sub-catalogues of that catalogue (Option C)
   */
  async getActiveItems(query?: { limit?: number; offset?: number; parentId?: string }) {
    const limit = Math.min(100, Math.max(1, query?.limit ?? 50));
    const offset = Math.max(0, query?.offset ?? 0);

    if (query?.parentId?.trim()) {
      // Option C: return sub-catalogues for the given parent catalogue
      const where = {
        catalogueId: query.parentId.trim(),
        isActive: true,
        coverImage: { not: '' },
        products: { some: {} },
      };

      const [items, total] = await Promise.all([
        this.prisma.subCatalogueItem.findMany({
          where,
          orderBy: { displayOrder: 'asc' },
          skip: offset,
          take: limit,
        }),
        this.prisma.subCatalogueItem.count({ where }),
      ]);

      return {
        data: items.map((item) => this.toSubCataloguePublicResponse(item)),
        meta: {
          total,
          limit,
          offset,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    }

    // Top-level catalogues: has products directly or in sub-catalogues
    const where = {
      isActive: true,
      coverImage: { not: '' },
      OR: [{ products: { some: {} } }, { subCatalogues: { some: { products: { some: {} } } } }],
    };

    const [items, total] = await Promise.all([
      this.prisma.catalogueItem.findMany({
        where,
        orderBy: { displayOrder: 'asc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.catalogueItem.count({ where }),
    ]);

    return {
      data: items.map((item) => this.toPublicResponse(item)),
      meta: {
        total,
        limit,
        offset,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  /**
   * Returns a single catalogue item by ID (public).
   * Option B: includes children array of sub-catalogues for breadcrumbs/navigation.
   */
  async getById(id: string) {
    const item = await this.prisma.catalogueItem.findUnique({
      where: { id },
      include: {
        subCatalogues: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Catalogue item not found');
    }

    const base = this.toPublicResponse(item);
    const children = item.subCatalogues.map((sc) => this.toSubCataloguePublicResponse(sc));
    return { ...base, children };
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
    const existing = await this.prisma.catalogueItem.findFirst({
      where: { title: { equals: dto.title.trim(), mode: 'insensitive' } },
    });
    if (existing) {
      throw new BadRequestException(`Catalogue with title "${dto.title}" already exists`);
    }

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

  /**
   * Bulk create catalogue items. Partial success: continues on validation/creation errors.
   * Each failed item is recorded in the errors array with its 0-based index.
   */
  async bulkImport(items: CreateCatalogueDto[], actor?: AuditUser): Promise<BulkImportResult> {
    if (!Array.isArray(items)) {
      throw new BadRequestException('Request body must be an array of catalogue items');
    }
    if (items.length > BULK_IMPORT_MAX_ITEMS) {
      throw new BadRequestException(
        `Cannot import more than ${BULK_IMPORT_MAX_ITEMS} items per request`,
      );
    }

    const result: BulkImportResult = { created: 0, failed: 0, errors: [] };
    const baseDisplayOrder = await this.prisma.catalogueItem.count();
    const createdTitles = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      const dto = plainToInstance(CreateCatalogueDto, raw, {
        enableImplicitConversion: true,
      });

      const validationErrors = await validate(dto);
      if (validationErrors.length > 0) {
        const messages = validationErrors.flatMap((e) => Object.values(e.constraints ?? {}));
        result.failed++;
        result.errors.push({ index: i, message: messages.join('; ') });
        continue;
      }

      const titleKey = dto.title.trim().toLowerCase();
      if (createdTitles.has(titleKey)) {
        result.failed++;
        result.errors.push({ index: i, message: 'Duplicate title (within same import)' });
        continue;
      }

      const existingInDb = await this.prisma.catalogueItem.findFirst({
        where: { title: { equals: dto.title.trim(), mode: 'insensitive' } },
      });
      if (existingInDb) {
        result.failed++;
        result.errors.push({ index: i, message: `Duplicate title: "${dto.title}" already exists` });
        continue;
      }

      try {
        const displayOrder =
          dto.displayOrder !== undefined ? dto.displayOrder : baseDisplayOrder + i;
        const mediaType =
          dto.mediaType === 'video' ? CatalogueMediaType.VIDEO : CatalogueMediaType.IMAGE;

        await this.prisma.catalogueItem.create({
          data: {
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
        });

        createdTitles.add(titleKey);

        if (actor?.id) {
          await this.auditService.log({
            entityType: 'catalogue',
            entityId: '(bulk)',
            action: 'CREATED',
            userId: actor.id,
            userEmail: actor.email,
            entityLabel: dto.title,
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

  /**
   * Import from the first sheet of an .xlsx, .xls, or .csv file (field name: `file`).
   * Headers: see `catalogue-bulk-sheet.ts`.
   */
  async bulkImportFromSpreadsheet(
    buffer: Buffer,
    actor?: AuditUser,
    originalname?: string,
  ): Promise<CatalogueSheetBulkResult> {
    const sheetRows = parseFirstSheetToRows(buffer, originalname, {
      maxDataRows: BULK_IMPORT_MAX_ITEMS,
    });
    const result: CatalogueSheetBulkResult = { created: 0, failed: 0, errors: [] };
    const baseDisplayOrder = await this.prisma.catalogueItem.count();
    const createdTitles = new Set<string>();
    let createdIndex = 0;

    for (const { excelRow, cells } of sheetRows) {
      const mapped = rowToCreateCatalogueDto(cells);
      if (mapped.ok === false) {
        result.failed++;
        result.errors.push({ row: excelRow, message: mapped.error });
        continue;
      }

      const dto = plainToInstance(CreateCatalogueDto, mapped.dto, {
        enableImplicitConversion: true,
      });
      const validationErrors = await validate(dto);
      if (validationErrors.length > 0) {
        const messages = validationErrors.flatMap((e) => Object.values(e.constraints ?? {}));
        result.failed++;
        result.errors.push({ row: excelRow, message: messages.join('; ') });
        continue;
      }

      const titleKey = dto.title.trim().toLowerCase();
      if (createdTitles.has(titleKey)) {
        result.failed++;
        result.errors.push({ row: excelRow, message: 'Duplicate title (within same file)' });
        continue;
      }

      const existingInDb = await this.prisma.catalogueItem.findFirst({
        where: { title: { equals: dto.title.trim(), mode: 'insensitive' } },
      });
      if (existingInDb) {
        result.failed++;
        result.errors.push({
          row: excelRow,
          message: `Duplicate title: "${dto.title}" already exists`,
        });
        continue;
      }

      try {
        const displayOrder =
          dto.displayOrder !== undefined ? dto.displayOrder : baseDisplayOrder + createdIndex;
        const mediaType =
          dto.mediaType === 'video' ? CatalogueMediaType.VIDEO : CatalogueMediaType.IMAGE;

        await this.prisma.catalogueItem.create({
          data: {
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
        });

        createdTitles.add(titleKey);
        createdIndex += 1;

        if (actor?.id) {
          await this.auditService.log({
            entityType: 'catalogue',
            entityId: '(bulk)',
            action: 'CREATED',
            userId: actor.id,
            userEmail: actor.email,
            entityLabel: dto.title,
          });
        }

        result.created++;
      } catch (err: any) {
        result.failed++;
        const msg =
          err?.message || err?.meta?.cause || (typeof err === 'string' ? err : 'Unknown error');
        result.errors.push({ row: excelRow, message: String(msg) });
      }
    }

    return result;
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

    // Allow delete only when all products have been removed or reassigned
    const productCount = await this.prisma.product.count({
      where: { catalogueId: id },
    });

    if (productCount > 0) {
      throw new BadRequestException(
        `Cannot delete catalogue: it has ${productCount} linked product(s). Delete or reassign all products first.`,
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
  }) {
    return {
      id: row.id,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
    };
  }

  private toSubCataloguePublicResponse(row: {
    id: string;
    catalogueId: string;
    title: string;
    titleAr: string | null;
    description: string | null;
    descriptionAr: string | null;
    coverImage: string;
    mediaType: CatalogueMediaType;
  }) {
    return {
      id: row.id,
      catalogueId: row.catalogueId,
      parentId: row.catalogueId,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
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
    displayOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count?: { products: number };
    createdBy?: {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
    } | null;
    updatedBy?: {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
    } | null;
  }) {
    const createdBy = row.createdBy
      ? {
          id: row.createdBy.id,
          email: row.createdBy.email,
          name:
            [row.createdBy.firstName, row.createdBy.lastName].filter(Boolean).join(' ') ||
            row.createdBy.email,
        }
      : null;
    const updatedBy = row.updatedBy
      ? {
          id: row.updatedBy.id,
          email: row.updatedBy.email,
          name:
            [row.updatedBy.firstName, row.updatedBy.lastName].filter(Boolean).join(' ') ||
            row.updatedBy.email,
        }
      : null;
    return {
      id: row.id,
      title: row.title,
      titleAr: row.titleAr ?? null,
      description: row.description ?? null,
      descriptionAr: row.descriptionAr ?? null,
      coverImage: row.coverImage,
      mediaType: row.mediaType === CatalogueMediaType.IMAGE ? 'image' : 'video',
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
