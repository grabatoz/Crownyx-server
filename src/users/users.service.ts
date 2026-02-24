import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';
import { UserRole } from '@prisma/client';
import { CreateUserDto, ApiRole } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const ROLE_TO_PRISMA: Record<ApiRole, UserRole> = {
  admin: UserRole.ADMIN,
  editor: UserRole.EDITOR,
  viewer: UserRole.MODERATOR,
};

const PRISMA_TO_ROLE: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'admin',
  [UserRole.EDITOR]: 'editor',
  [UserRole.MODERATOR]: 'viewer',
  [UserRole.CUSTOMER]: 'viewer',
};

/** Excluded from list so the primary admin is not shown/edited in CMS */
const EXCLUDED_EMAIL_FROM_LIST = 'admin@crown-excel.com';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private toUserResponse(row: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    const name =
      [row.firstName, row.lastName].filter(Boolean).join(' ') || row.email;
    return {
      id: row.id,
      name,
      email: row.email,
      role: PRISMA_TO_ROLE[row.role] ?? 'viewer',
      active: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async list() {
    const rows = await this.prisma.user.findMany({
      where: { email: { not: EXCLUDED_EMAIL_FROM_LIST } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    const data = rows.map((r) => this.toUserResponse(r));
    return { data };
  }

  async getOne(id: string) {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!row) {
      throw new NotFoundException('User not found');
    }
    return this.toUserResponse(row);
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const role = dto.role ? ROLE_TO_PRISMA[dto.role] : UserRole.ADMIN;
    const isActive = dto.active !== false;
    const row = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase().trim(),
        password: hashedPassword,
        firstName: dto.name.trim(),
        lastName: null,
        role,
        isActive,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return this.toUserResponse(row);
  }

  async update(id: string, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('User not found');
    }
    if (dto.email !== undefined) {
      const other = await this.prisma.user.findFirst({
        where: {
          email: dto.email.toLowerCase().trim(),
          id: { not: id },
        },
      });
      if (other) {
        throw new ConflictException('User with this email already exists');
      }
    }
    const data: Parameters<PrismaService['user']['update']>[0]['data'] = {};
    if (dto.name !== undefined) {
      data.firstName = dto.name.trim();
      data.lastName = null;
    }
    if (dto.email !== undefined) {
      data.email = dto.email.toLowerCase().trim();
    }
    if (dto.role !== undefined) {
      data.role = ROLE_TO_PRISMA[dto.role];
    }
    if (dto.active !== undefined) {
      data.isActive = dto.active;
    }
    if (dto.password !== undefined && dto.password.length > 0) {
      data.password = await bcrypt.hash(dto.password, 10);
    }
    const row = await this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return this.toUserResponse(row);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('User not found');
    }
    await this.prisma.user.delete({ where: { id } });
  }
}
