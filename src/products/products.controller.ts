import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  create(
    @Body() createProductDto: CreateProductDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.productsService.create(createProductDto, user);
  }

  /** CMS: bulk import from first sheet of an Excel workbook (field name: file) */
  @Post('bulk-import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  bulkImport(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException(
        'No file uploaded. Use field name "file" with an .xlsx or .xls workbook.',
      );
    }
    return this.productsService.bulkImportFromExcelBuffer(
      file.buffer,
      user,
      file.originalname,
    );
  }

  /** CMS: list ALL products (ignores catalogue isActive) */
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  findAllAdmin(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('catalogueId') catalogueId?: string,
    @Query('subCatalogueId') subCatalogueId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('isFeatured') isFeatured?: string,
  ) {
    return this.productsService.findAll({
      page: page ? Number.parseInt(page, 10) : undefined,
      limit: limit ? Number.parseInt(limit, 10) : undefined,
      catalogueId,
      subCatalogueId,
      status,
      search,
      isFeatured: isFeatured === 'true' ? true : undefined,
      isAdmin: true,
    });
  }

  /** Public: list products (hides products of disabled catalogues) */
  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('catalogueId') catalogueId?: string,
    @Query('subCatalogueId') subCatalogueId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('isFeatured') isFeatured?: string,
  ) {
    return this.productsService.findAll({
      page: page ? Number.parseInt(page, 10) : undefined,
      limit: limit ? Number.parseInt(limit, 10) : undefined,
      catalogueId,
      subCatalogueId,
      status,
      search,
      isFeatured: isFeatured === 'true' ? true : undefined,
      isAdmin: false,
    });
  }

  /** CMS: get single product (ignores catalogue isActive) */
  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  findOneAdmin(@Param('id') id: string) {
    return this.productsService.findOne(id, true);
  }

  /** Get single product: authenticated admin/editor see any status; public sees PUBLISHED only */
  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user?: { role: UserRole }) {
    const isAdmin =
      user?.role === UserRole.ADMIN || user?.role === UserRole.EDITOR;
    return this.productsService.findOne(id, isAdmin);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.productsService.update(id, updateProductDto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  @Post(':id/duplicate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  duplicate(@Param('id') id: string) {
    return this.productsService.duplicate(id);
  }
}
