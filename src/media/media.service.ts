import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { getUploadsPath } from '../common/local-storage';

@Injectable()
export class MediaService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: { search?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.search) {
      where.OR = [
        { filename: { contains: query.search, mode: 'insensitive' } },
        { alt: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [media, total] = await Promise.all([
      this.prisma.media.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.media.count({ where }),
    ]);

    return {
      data: media,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const media = await this.prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  async create(file: Express.Multer.File, url: string) {
    const media = await this.prisma.media.create({
      data: {
        url,
        filename: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      },
    });

    return { id: media.id, url: media.url };
  }

  async removeByUrl(url: string) {
    if (!url || typeof url !== 'string') {
      throw new NotFoundException('Media not found');
    }
    // Normalize: extract path from full URL (http://host/uploads/file.png) or use as-is (/uploads/file.png)
    let path = url.trim();
    if (path.startsWith('http://') || path.startsWith('https://')) {
      try {
        const urlObj = new URL(path);
        path = urlObj.pathname;
      } catch {
        path = path.replace(/^https?:\/\/[^/]+/, '');
      }
    }
    if (!path.startsWith('/')) path = '/' + path;
    const media = await this.prisma.media.findFirst({
      where: { url: path },
    });
    if (!media) {
      throw new NotFoundException('Media not found');
    }
    return this.remove(media.id);
  }

  async remove(id: string) {
    const media = await this.prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Remove file from storage first (url: /uploads/file.png or full URL)
    let relativePath = media.url;
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      try {
        const urlObj = new URL(relativePath);
        relativePath = urlObj.pathname;
      } catch {
        relativePath = relativePath.replace(/^https?:\/\/[^/]+/, '');
      }
    }
    if (relativePath.startsWith('/')) relativePath = relativePath.slice(1);
    if (relativePath.startsWith('uploads/')) {
      const filePath = join(getUploadsPath(), relativePath.replace(/^uploads\//, ''));
      try {
        await unlink(filePath);
      } catch {
        // Ignore if file already missing
      }
    }

    await this.prisma.media.delete({
      where: { id },
    });

    return { message: 'Media deleted successfully' };
  }
}
