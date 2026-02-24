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
} from '@nestjs/common';
import { CatalogueService } from './catalogue.service';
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
  constructor(private readonly catalogueService: CatalogueService) {}

  /** Public: active catalogue items for landing page */
  @Get('public')
  getActiveItems() {
    return this.catalogueService.getActiveItems();
  }

  /** Public: single catalogue item by ID */
  @Get('public/:id')
  getById(@Param('id') id: string) {
    return this.catalogueService.getById(id);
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
