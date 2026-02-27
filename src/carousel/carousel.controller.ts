import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { CarouselService } from './carousel.service';
import { CarouselResponseDto } from './dto/carousel-response.dto';
import { CreateCarouselSlideDto } from './dto/create-carousel-slide.dto';
import { UpdateCarouselSlideDto } from './dto/update-carousel-slide.dto';
import { ReorderCarouselSlidesDto } from './dto/reorder-carousel-slides.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Carousel API: public GET /carousel/slides for landing; protected CRUD for CMS.
 */
@Controller('carousel')
export class CarouselController {
  constructor(private readonly carouselService: CarouselService) {}

  /** Public: hero carousel for landing page */
  @Get('slides')
  getSlides(): Promise<CarouselResponseDto> {
    return this.carouselService.getSlides();
  }

  /** CMS: list slides with optional search, filters, and pagination */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  getAll(
    @Query('search') search?: string,
    @Query('mediaType') mediaType?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.carouselService.getPaginatedForManagement({
      search: search?.trim() || undefined,
      mediaType: mediaType?.trim() || undefined,
      status: status?.trim() || undefined,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
    });
  }

  /** CMS: create slide */
  @Post('slides')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  create(
    @Body() dto: CreateCarouselSlideDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.carouselService.create(dto, user);
  }

  /** CMS: bulk import carousel slides (JSON body: array or { slides: [...] }) */
  @Post('slides/bulk-import')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  bulkImport(
    @Body() body: CreateCarouselSlideDto[] | { slides: CreateCarouselSlideDto[] },
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    const items = Array.isArray(body) ? body : body?.slides;
    if (!items || !Array.isArray(items)) {
      throw new BadRequestException(
        'Request body must be an array of carousel slides or { "slides": [...] }',
      );
    }
    return this.carouselService.bulkImport(items, user);
  }

  /** CMS: reorder slides (must be before :id routes) */
  @Put('slides/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  reorder(@Body() dto: ReorderCarouselSlidesDto) {
    return this.carouselService.reorder(dto.orderedIds);
  }

  /** CMS: update slide */
  @Patch('slides/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCarouselSlideDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.carouselService.update(id, dto, user);
  }

  /** CMS: delete slide */
  @Delete('slides/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  delete(@Param('id') id: string) {
    return this.carouselService.delete(id);
  }
}
