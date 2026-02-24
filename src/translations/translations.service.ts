import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateTranslationDto } from './dto/create-translation.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';

@Injectable()
export class TranslationsService {
  constructor(private prisma: PrismaService) {}

  async create(createTranslationDto: CreateTranslationDto) {
    const translation = await this.prisma.translation.create({
      data: createTranslationDto,
    });

    return translation;
  }

  async findAll(section?: string) {
    const where: any = {};
    if (section) {
      where.section = section;
    }

    const translations = await this.prisma.translation.findMany({
      where,
      orderBy: { key: 'asc' },
    });

    return translations;
  }

  async findOne(id: string) {
    const translation = await this.prisma.translation.findUnique({
      where: { id },
    });

    if (!translation) {
      throw new NotFoundException('Translation not found');
    }

    return translation;
  }

  async findByKey(key: string) {
    const translation = await this.prisma.translation.findUnique({
      where: { key },
    });

    return translation;
  }

  async update(id: string, updateTranslationDto: UpdateTranslationDto) {
    const translation = await this.prisma.translation.findUnique({
      where: { id },
    });

    if (!translation) {
      throw new NotFoundException('Translation not found');
    }

    const updated = await this.prisma.translation.update({
      where: { id },
      data: updateTranslationDto,
    });

    return updated;
  }

  async remove(id: string) {
    const translation = await this.prisma.translation.findUnique({
      where: { id },
    });

    if (!translation) {
      throw new NotFoundException('Translation not found');
    }

    await this.prisma.translation.delete({
      where: { id },
    });

    return { message: 'Translation deleted successfully' };
  }

  async import(translations: CreateTranslationDto[]) {
    const results = await Promise.all(
      translations.map(async (translation) => {
        const existing = await this.prisma.translation.findUnique({
          where: { key: translation.key },
        });

        if (existing) {
          return this.prisma.translation.update({
            where: { key: translation.key },
            data: translation,
          });
        }

        return this.prisma.translation.create({
          data: translation,
        });
      }),
    );

    return results;
  }

  async export() {
    const translations = await this.prisma.translation.findMany({
      orderBy: { key: 'asc' },
    });

    return translations;
  }
}
