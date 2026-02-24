import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

/**
 * Activity feed for CMS: "what happened today" (created/updated with who did it).
 */
@Controller('activity')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.EDITOR, UserRole.MODERATOR)
export class ActivityController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * GET /activity?date=YYYY-MM-DD&limit=50
   * Returns audit entries for the given date (default: today).
   */
  @Get()
  getActivity(
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.getActivity({
      date: date || undefined,
      limit: limit ? Number.parseInt(limit, 10) : undefined,
    });
  }
}
