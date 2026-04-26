import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage, memoryStorage } from 'multer';
import { extname, join } from 'node:path';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { CatalogueService } from './catalogue.service';
import { ProductsService } from '../products/products.service';
import { CreateCatalogueDto } from './dto/create-catalogue.dto';
import { UpdateCatalogueDto } from './dto/update-catalogue.dto';
import { ReorderCatalogueDto } from './dto/reorder-catalogue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Catalogue API: public GET /catalogue for landing; protected CRUD for CMS.
 */
@Controller('catalogue')
export class CatalogueController {
  constructor(
    private readonly catalogueService: CatalogueService,
    private readonly productsService: ProductsService,
  ) {}

  /** Public: active catalogue items for landing page (supports limit, offset, parentId) */
  @Get('public')
  getActiveItems(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('parentId') parentId?: string,
  ) {
    return this.catalogueService.getActiveItems({
      limit: limit ? Number.parseInt(limit, 10) : undefined,
      offset: offset ? Number.parseInt(offset, 10) : undefined,
      parentId: parentId?.trim() || undefined,
    });
  }

  /** Public: single catalogue item by ID */
  @Get('public/:id')
  getById(@Param('id') id: string) {
    return this.catalogueService.getById(id);
  }

  /** Public: get products for a catalogue by ID */
  @Get(':id/products')
  getProductsByCatalogueId(
    @Param('id') catalogueId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.productsService.findAll({
      catalogueId,
      page: page ? Number.parseInt(page, 10) : undefined,
      limit: limit ? Number.parseInt(limit, 10) : undefined,
      status,
      search,
      isAdmin: false,
    });
  }

  /** CMS: list catalogue items with optional search, filters, and pagination */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  getAll(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.catalogueService.getPaginatedForManagement({
      search: search?.trim() || undefined,
      status: status?.trim() || undefined,
      page: page ? Number.parseInt(page, 10) : 1,
      limit: limit ? Number.parseInt(limit, 10) : 10,
    });
  }

  /** CMS: create catalogue item */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  create(
    @Body() dto: CreateCatalogueDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.catalogueService.create(dto, user);
  }

  /** CMS: bulk import from the first sheet of an Excel/CSV file (field name: `file`) */
  @Post('bulk-import/sheet')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  bulkImportFromSheet(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException(
        'No file uploaded. Use field name "file" with an .xlsx, .xls, or .csv file.',
      );
    }
    return this.catalogueService.bulkImportFromSpreadsheet(
      file.buffer,
      user,
      file.originalname,
    );
  }

  /** CMS: bulk import catalogue items (JSON body: array or { items: [...] }) */
  @Post('bulk-import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  bulkImport(
    @Body() body: CreateCatalogueDto[] | { items: CreateCatalogueDto[] },
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    const items = Array.isArray(body) ? body : body?.items;
    if (!items || !Array.isArray(items)) {
      throw new BadRequestException(
        'Request body must be an array of catalogue items or { "items": [...] }',
      );
    }
    return this.catalogueService.bulkImport(items, user);
  }

  /** CMS: bulk import from uploaded JSON file (file is deleted after processing) */
  @Post('bulk-import/file')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = join(process.cwd(), 'uploads');
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `bulk-import-${uniqueSuffix}${extname(file.originalname) || '.json'}`);
        },
      }),
      limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
    }),
  )
  async bulkImportFromFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded. Use field name "file".');
    }

    let result;
    try {
      const content = await readFile(file.path, 'utf-8');
      const parsed = JSON.parse(content) as CreateCatalogueDto[] | { items: CreateCatalogueDto[] };
      const items = Array.isArray(parsed) ? parsed : parsed?.items;
      if (!items || !Array.isArray(items)) {
        throw new BadRequestException(
          'File must contain a JSON array of catalogue items or { "items": [...] }',
        );
      }
      result = await this.catalogueService.bulkImport(items, user);
    } catch (err: any) {
      if (err instanceof BadRequestException || err?.response) {
        throw err;
      }
      throw new BadRequestException(
        err?.message || 'Invalid JSON in file',
      );
    } finally {
      try {
        unlinkSync(file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
    return result;
  }

  /** CMS: reorder catalogue items (must be before :id routes) */
  @Patch('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  reorder(@Body() dto: ReorderCatalogueDto) {
    return this.catalogueService.reorder(dto.orderedIds);
  }

  /** CMS: update catalogue item */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCatalogueDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.catalogueService.update(id, dto, user);
  }

  /** CMS: delete catalogue item */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  delete(@Param('id') id: string) {
    return this.catalogueService.delete(id);
  }
}
