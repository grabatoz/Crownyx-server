import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { FeaturedService } from './featured.service';
import { UpdateFeaturedDto } from './dto/update-featured.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('featured')
export class FeaturedController {
  constructor(private readonly featuredService: FeaturedService) {}

  @Get()
  getFeatured() {
    return this.featuredService.getFeatured();
  }

  @Put()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(@Body() updateFeaturedDto: UpdateFeaturedDto) {
    return this.featuredService.update(updateFeaturedDto);
  }
}
