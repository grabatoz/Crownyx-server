import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ReorderCategoriesDto } from './dto/reorder-categories.dto';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async create(createCategoryDto: CreateCategoryDto) {
    // Generate slug from name
    const slug = this.generateSlug(createCategoryDto.name);

    // Check if slug already exists
    const existing = await this.prisma.category.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new NotFoundException('Category with this name already exists');
    }

    const category = await this.prisma.category.create({
      data: {
        name: createCategoryDto.name,
        nameAr: createCategoryDto.nameAr,
        slug,
        description: createCategoryDto.description,
        descriptionAr: createCategoryDto.descriptionAr,
        image: createCategoryDto.image,
        icon: createCategoryDto.icon,
        colorGradient: createCategoryDto.colorGradient,
        displayOrder: createCategoryDto.displayOrder || 0,
        isActive: createCategoryDto.isActive ?? true,
        parentId: createCategoryDto.parentId,
      },
      include: {
        parent: true,
        children: true,
      },
    });

    return category;
  }

  async findAll() {
    const categories = await this.prisma.category.findMany({
      include: {
        parent: true,
        children: true,
      },
      orderBy: { displayOrder: 'asc' },
    });

    return categories;
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Generate new slug if name changed
    let slug = category.slug;
    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      slug = this.generateSlug(updateCategoryDto.name);
    }

    const updatedCategory = await this.prisma.category.update({
      where: { id },
      data: {
        name: updateCategoryDto.name,
        nameAr: updateCategoryDto.nameAr,
        slug,
        description: updateCategoryDto.description,
        descriptionAr: updateCategoryDto.descriptionAr,
        image: updateCategoryDto.image,
        icon: updateCategoryDto.icon,
        colorGradient: updateCategoryDto.colorGradient,
        displayOrder: updateCategoryDto.displayOrder,
        isActive: updateCategoryDto.isActive,
        parentId: updateCategoryDto.parentId,
      },
      include: {
        parent: true,
        children: true,
      },
    });

    return updatedCategory;
  }

  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    await this.prisma.category.delete({
      where: { id },
    });

    return { message: 'Category deleted successfully' };
  }

  async reorder(reorderDto: ReorderCategoriesDto) {
    const updates = reorderDto.categoryIds.map((id, index) =>
      this.prisma.category.update({
        where: { id },
        data: { displayOrder: index },
      }),
    );

    await Promise.all(updates);

    return this.findAll();
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
