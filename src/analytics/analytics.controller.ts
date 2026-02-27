import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { AnalyticsQueryDto, AnalyticsDateRangeDto } from './dto/analytics-query.dto';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  getOverview(@Query() query: AnalyticsDateRangeDto) {
    return this.analyticsService.getOverview(query.startDate, query.endDate);
  }

  @Get('traffic-sources')
  getTrafficSources(@Query() query: AnalyticsQueryDto) {
    return this.analyticsService.getTrafficSources(
      query.startDate,
      query.endDate,
      query.limit ?? 10,
    );
  }

  @Get('top-pages')
  getTopPages(@Query() query: AnalyticsQueryDto) {
    return this.analyticsService.getTopPages(
      query.startDate,
      query.endDate,
      query.limit ?? 10,
    );
  }

  @Get('demographics')
  getDemographics(@Query() query: AnalyticsQueryDto) {
    return this.analyticsService.getDemographics(
      query.startDate,
      query.endDate,
      query.limit ?? 10,
    );
  }
}
