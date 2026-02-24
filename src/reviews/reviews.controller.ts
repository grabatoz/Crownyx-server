import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Put,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Reviews API: public GET for landing; CMS list/create/update/approve/reject/delete require JWT.
 */
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /** Public: approved reviews for landing page. No auth. Returns latest 12 by default; optional ?limit=&productId= */
  @Get('public')
  getPublic(@Query('limit') limit?: string, @Query('productId') productId?: string) {
    const limitNum = limit ? Number.parseInt(limit, 10) : undefined;
    return this.reviewsService.getPublicReviews(limitNum, productId);
  }

  /** CMS: list reviews with pagination, search, and filters. 200 → { data, meta } */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  list(@Query() query: ListReviewsQueryDto) {
    return this.reviewsService.list(query);
  }

  /** CMS: get one review. 200 → single review object */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  getOne(@Param('id') id: string) {
    return this.reviewsService.getOne(id);
  }

  /** CMS: create review. 201 → created review object */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  create(
    @Body() dto: CreateReviewDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.reviewsService.create(dto, user);
  }

  /** CMS: update review (partial). 200 → updated review object */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.reviewsService.update(id, dto, user);
  }

  /** CMS: approve review. 200 → review with status APPROVED */
  @Put(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  approve(
    @Param('id') id: string,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.reviewsService.approve(id, user);
  }

  /** CMS: reject review. 200 → review with status REJECTED */
  @Put(':id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  reject(
    @Param('id') id: string,
    @CurrentUser() user?: { id: string; email?: string; firstName?: string; lastName?: string },
  ) {
    return this.reviewsService.reject(id, user);
  }

  /** CMS: delete review. 204 no body */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
  async remove(@Param('id') id: string) {
    await this.reviewsService.remove(id);
  }
}
