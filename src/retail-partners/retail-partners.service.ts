import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CreateRetailPartnerDto } from './dto/create-retail-partner.dto';
import { UpdateRetailPartnerDto } from './dto/update-retail-partner.dto';

type AuditUser =
  | { id: string; email?: string; firstName?: string; lastName?: string }
  | undefined;

type RetailPartnerRow = {
  id: string;
  name: string;
  logoUrl: string;
  linkUrl: string;
  backgroundColor: string;
  logoFit: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class RetailPartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /** Public: active partners for the landing "Available at" section. */
  async getPublic() {
    const rows = await this.prisma.retailPartner.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { partners: rows.map((row) => this.toResponse(row)) };
  }

  /** CMS: every partner, active or not, in display order. */
  async getAllForManagement() {
    const rows = await this.prisma.retailPartner.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { data: rows.map((row) => this.toResponse(row)) };
  }

  async create(dto: CreateRetailPartnerDto, actor?: AuditUser) {
    const count = await this.prisma.retailPartner.count();
    const partner = await this.prisma.retailPartner.create({
      data: {
        name: dto.name.trim(),
        logoUrl: dto.logoUrl.trim(),
        linkUrl: dto.linkUrl.trim(),
        backgroundColor: dto.backgroundColor ?? '#ffffff',
        logoFit: dto.logoFit ?? 'contain',
        displayOrder: dto.displayOrder ?? count,
        isActive: dto.isActive ?? true,
        createdById: actor?.id,
        updatedById: actor?.id,
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'retail_partner',
        entityId: partner.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: partner.name,
      });
    }
    return this.toResponse(partner);
  }

  async update(id: string, dto: UpdateRetailPartnerDto, actor?: AuditUser) {
    const existing = await this.prisma.retailPartner.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Retail partner not found');
    }

    const partner = await this.prisma.retailPartner.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl.trim() }),
        ...(dto.linkUrl !== undefined && { linkUrl: dto.linkUrl.trim() }),
        ...(dto.backgroundColor !== undefined && {
          backgroundColor: dto.backgroundColor,
        }),
        ...(dto.logoFit !== undefined && { logoFit: dto.logoFit }),
        ...(dto.displayOrder !== undefined && {
          displayOrder: dto.displayOrder,
        }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(actor?.id && { updatedById: actor.id }),
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'retail_partner',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: partner.name,
      });
    }
    return this.toResponse(partner);
  }

  async delete(id: string) {
    const existing = await this.prisma.retailPartner.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Retail partner not found');
    }
    await this.prisma.retailPartner.delete({ where: { id } });
    return { message: 'Retail partner deleted' };
  }

  async reorder(orderedIds: string[]) {
    await this.prisma.$transaction(
      orderedIds.map((id, index) =>
        this.prisma.retailPartner.update({
          where: { id },
          data: { displayOrder: index },
        }),
      ),
    );
    return this.getAllForManagement();
  }

  private toResponse(row: RetailPartnerRow) {
    return {
      id: row.id,
      name: row.name,
      logoUrl: row.logoUrl,
      linkUrl: row.linkUrl,
      backgroundColor: row.backgroundColor,
      logoFit: row.logoFit === 'cover' ? 'cover' : 'contain',
      displayOrder: row.displayOrder,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
