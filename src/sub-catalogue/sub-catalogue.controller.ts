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
import { SubCatalogueService } from './sub-catalogue.service';
import { CreateSubCatalogueDto } from './dto/create-sub-catalogue.dto';
import { UpdateSubCatalogueDto } from './dto/update-sub-catalogue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('sub-catalogue')
export class SubCatalogueController {
  constructor(private readonly subCatalogueService: SubCatalogueService) {}

  /** Public: single sub-catalogue by ID (for sub-catalogue detail pages) */
  @Get('public/:id')
  getByIdPublic(@Param('id') id: string) {
    return this.subCatalogueService.getByIdPublic(id);
  }

  /** CMS: list sub-catalogue items with search, filters, and pagination */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  getAll(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('catalogueId') catalogueId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.subCatalogueService.getPaginatedForManagement({
      search: search?.trim() || undefined,
      status: status?.trim() || undefined,
      catalogueId: catalogueId?.trim() || undefined,
      page: page ? Number.parseInt(page, 10) : 1,
      limit: limit ? Number.parseInt(limit, 10) : 10,
    });
  }

  /** CMS: create sub-catalogue item */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  create(
    @Body() dto: CreateSubCatalogueDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.subCatalogueService.create(dto, user);
  }

  /** CMS: update sub-catalogue item */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSubCatalogueDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.subCatalogueService.update(id, dto, user);
  }

  /** CMS: delete sub-catalogue item */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  delete(@Param('id') id: string) {
    return this.subCatalogueService.delete(id);
  }
}
