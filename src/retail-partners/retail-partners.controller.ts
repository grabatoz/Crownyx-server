import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { RetailPartnersService } from './retail-partners.service';
import { CreateRetailPartnerDto } from './dto/create-retail-partner.dto';
import { UpdateRetailPartnerDto } from './dto/update-retail-partner.dto';
import { ReorderRetailPartnersDto } from './dto/reorder-retail-partners.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Retail partners API: public GET /retail-partners/public for the landing
 * "Available at" section; protected CRUD for the CMS.
 */
@Controller('retail-partners')
export class RetailPartnersController {
  constructor(private readonly retailPartnersService: RetailPartnersService) {}

  /** Public: active partners in display order */
  @Get('public')
  getPublic() {
    return this.retailPartnersService.getPublic();
  }

  /** CMS: list all partners */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  getAll() {
    return this.retailPartnersService.getAllForManagement();
  }

  /** CMS: add a partner */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  create(
    @Body() dto: CreateRetailPartnerDto,
    @CurrentUser()
    user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.retailPartnersService.create(dto, user);
  }

  /** CMS: reorder partners */
  @Put('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  reorder(@Body() dto: ReorderRetailPartnersDto) {
    return this.retailPartnersService.reorder(dto.orderedIds);
  }

  /** CMS: update a partner */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRetailPartnerDto,
    @CurrentUser()
    user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.retailPartnersService.update(id, dto, user);
  }

  /** CMS: delete a partner */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  delete(@Param('id') id: string) {
    return this.retailPartnersService.delete(id);
  }
}
