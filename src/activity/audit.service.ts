import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditAction } from '@prisma/client';

export type EntityType = 'product' | 'catalogue' | 'sub_catalogue' | 'carousel' | 'review' | 'settings' | 'retail_partner';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    entityType: EntityType;
    entityId: string;
    action: AuditAction;
    userId: string;
    userEmail?: string | null;
    entityLabel?: string | null;
  }) {
    await this.prisma.auditLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        userId: params.userId,
        userEmail: params.userEmail ?? undefined,
        entityLabel: params.entityLabel ?? undefined,
      },
    });
  }

  async getActivity(options: { date?: string; limit?: number } = {}) {
    const limit = Math.min(100, Math.max(1, options.limit ?? 50));
    const date = options.date ? new Date(options.date) : new Date();
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const rows = await this.prisma.auditLog.findMany({
      where: {
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return {
      data: rows.map((r) => ({
        id: r.id,
        entityType: r.entityType,
        entityId: r.entityId,
        action: r.action,
        entityLabel: r.entityLabel,
        user: r.user
          ? {
              id: r.user.id,
              email: r.user.email,
              name: [r.user.firstName, r.user.lastName].filter(Boolean).join(' ') || r.user.email,
            }
          : null,
        createdAt: r.createdAt.toISOString(),
      })),
      date: date.toISOString().slice(0, 10),
    };
  }
}
