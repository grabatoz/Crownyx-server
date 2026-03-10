import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../activity/audit.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  /** Ensure price, discount, rating are plain numbers; keyFeatures as string[] */
  private serializeProduct<T extends {
    price?: unknown;
    discount?: unknown;
    rating?: unknown;
    keyFeatures?: Array<{ value: string; order?: number }>;
  }>(product: T): Omit<T, 'keyFeatures'> & { keyFeatures: string[] } {
    const kf = product.keyFeatures;
    const keyFeatures = Array.isArray(kf)
      ? [...kf].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((x) => x.value)
      : [];
    return {
      ...product,
      price: product.price != null ? Number(product.price) : product.price,
      discount: product.discount != null ? Number(product.discount) : product.discount,
      rating: product.rating != null ? Number(product.rating) : product.rating,
      keyFeatures,
    };
  }

  private includeAuditUser(row: {
    createdBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
    updatedBy?: { id: string; email: string; firstName: string | null; lastName: string | null } | null;
  }) {
    const createdBy = row.createdBy
      ? { id: row.createdBy.id, email: row.createdBy.email, name: [row.createdBy.firstName, row.createdBy.lastName].filter(Boolean).join(' ') || row.createdBy.email }
      : null;
    const updatedBy = row.updatedBy
      ? { id: row.updatedBy.id, email: row.updatedBy.email, name: [row.updatedBy.firstName, row.updatedBy.lastName].filter(Boolean).join(' ') || row.updatedBy.email }
      : null;
    return { ...row, createdBy, updatedBy };
  }

  async create(createProductDto: CreateProductDto, actor?: AuditUser) {
    const { catalogueId, subCatalogueId } = await this.resolveCatalogueAssignment(
      createProductDto.catalogueId,
      createProductDto.subCatalogueId,
    );

    // Check if SKU already exists
    const existingProduct = await this.prisma.product.findUnique({
      where: { sku: createProductDto.sku },
    });

    if (existingProduct) {
      throw new BadRequestException('Product with this SKU already exists');
    }

    // Generate slug from name
    const slug = this.generateSlug(createProductDto.name);

    // Create product with related data
    const product = await this.prisma.product.create({
      data: {
        name: createProductDto.name,
        tagline: createProductDto.tagline,
        description: createProductDto.description,
        detailedDescription: createProductDto.detailedDescription,
        sku: createProductDto.sku,
        price: createProductDto.price,
        discount: createProductDto.discount || 0,
        brand: createProductDto.brand,
        catalogueId,
        subCatalogueId,
        isFeatured: createProductDto.isFeatured || false,
        hasDetailPage: createProductDto.hasDetailPage ?? true,
        ctaLink: createProductDto.ctaLink && String(createProductDto.ctaLink).trim() !== ''
          ? String(createProductDto.ctaLink).trim()
          : null,
        status: createProductDto.status || 'DRAFT',
        slug,
        createdById: actor?.id,
        updatedById: actor?.id,
        images: {
          create: (createProductDto.images || []).map((url, index) => ({
            url,
            order: index,
            isPrimary: index === 0,
          })),
        },
        attributes: {
          create: (createProductDto.specs || []).map((spec) => {
            const [name, value] = spec.includes(':')
              ? spec.split(':').map((s) => s.trim())
              : ['Spec', spec];
            return { name, value };
          }),
        },
        featureDetails: {
          create: (createProductDto.featureDetails || []).map((fd) => ({
            mode: fd.mode ?? 'imageText',
            title: fd.title ?? null,
            description: fd.description ?? null,
            image: fd.image,
            order: fd.order ?? 0,
          })),
        },
        specifications: {
          create: (createProductDto.specifications || []).map((spec, i) => ({
            label: spec.label,
            value: spec.value,
            order: spec.order ?? i,
          })),
        },
        keyFeatures: {
          create: (createProductDto.keyFeatures || []).map((val, i) => ({
            value: val,
            order: i,
          })),
        },
      },
      include: {
        catalogue: { select: { id: true, title: true, titleAr: true } },
        subCatalogue: {
          select: {
            id: true,
            title: true,
            titleAr: true,
            catalogue: { select: { id: true, title: true, titleAr: true } },
          },
        },
        images: true,
        attributes: true,
        featureDetails: true,
        specifications: true,
        keyFeatures: true,
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        _count: { select: { reviews: true } },
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'product',
        entityId: product.id,
        action: 'CREATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: product.name,
      });
    }
    const audit = this.includeAuditUser(product);
    return { ...this.serializeProduct(product), createdBy: audit.createdBy, updatedBy: audit.updatedBy };
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    catalogueId?: string;
    subCatalogueId?: string;
    status?: string;
    search?: string;
    isFeatured?: boolean;
    isAdmin?: boolean;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const andConditions: Prisma.ProductWhereInput[] = [];

    if (query.subCatalogueId) {
      andConditions.push({ subCatalogueId: query.subCatalogueId });
    } else if (query.catalogueId) {
      // Products directly in this catalogue OR in any of its sub-catalogues
      andConditions.push({
        OR: [
          { catalogueId: query.catalogueId },
          {
            subCatalogue: { catalogueId: query.catalogueId },
          },
        ],
      });
    }

    if (query.status) {
      andConditions.push({ status: query.status as 'DRAFT' | 'PUBLISHED' | 'COMING_SOON' });
    }

    // Public API: filter by PUBLISHED or COMING_SOON
    if (!query.isAdmin) {
      andConditions.push({ status: { in: ['PUBLISHED', 'COMING_SOON'] } });
    }

    if (query.isFeatured !== undefined) {
      andConditions.push({ isFeatured: query.isFeatured });
    }

    const searchTerm = query.search?.trim();
    if (searchTerm) {
      andConditions.push({
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { description: { contains: searchTerm, mode: 'insensitive' } },
          { sku: { contains: searchTerm, mode: 'insensitive' } },
        ],
      });
    }

    // Public endpoints: hide products whose catalogue/sub-catalogue is disabled
    if (!query.isAdmin) {
      andConditions.push({
        OR: [
          { catalogue: { isActive: true } },
          {
            subCatalogue: {
              isActive: true,
              catalogue: { isActive: true },
            },
          },
        ],
      });
    }

    const where: Prisma.ProductWhereInput =
      andConditions.length === 1
        ? andConditions[0]
        : andConditions.length > 1
          ? { AND: andConditions }
          : {};

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          catalogue: { select: { id: true, title: true, titleAr: true } },
          subCatalogue: {
            select: {
              id: true,
              title: true,
              titleAr: true,
              catalogue: { select: { id: true, title: true, titleAr: true } },
            },
          },
          images: {
            orderBy: { order: 'asc' },
          },
          _count: {
            select: { reviews: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((p) => this.serializeProduct(p)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, isAdmin = false) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        catalogue: { select: { id: true, title: true, titleAr: true, isActive: true } },
        subCatalogue: {
          select: {
            id: true,
            title: true,
            titleAr: true,
            isActive: true,
            catalogue: { select: { id: true, title: true, titleAr: true, isActive: true } },
          },
        },
        images: {
          orderBy: { order: 'asc' },
        },
        attributes: true,
        featureDetails: {
          orderBy: { order: 'asc' },
        },
        specifications: {
          orderBy: { order: 'asc' },
        },
        keyFeatures: {
          orderBy: { order: 'asc' },
        },
        reviews: {
          where: { status: 'APPROVED' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        updatedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Public endpoints: hide products whose catalogue/sub-catalogue is disabled or product not published
    if (!isAdmin) {
      const catalogueActive = product.catalogue?.isActive ?? false;
      const subCatalogueActive =
        product.subCatalogue?.isActive &&
        product.subCatalogue?.catalogue?.isActive;
      if (!catalogueActive && !subCatalogueActive) {
        throw new NotFoundException('Product not found');
      }
      if (product.status !== 'PUBLISHED' && product.status !== 'COMING_SOON') {
        throw new NotFoundException('Product not found');
      }
    }

    const audit = this.includeAuditUser(product);
    return { ...this.serializeProduct(product), createdBy: audit.createdBy, updatedBy: audit.updatedBy };
  }

  async update(id: string, updateProductDto: UpdateProductDto, actor?: AuditUser) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (updateProductDto.sku !== undefined && updateProductDto.sku !== product.sku) {
      const existing = await this.prisma.product.findFirst({
        where: { sku: updateProductDto.sku, id: { not: id } },
      });
      if (existing) {
        throw new BadRequestException('Product with this SKU already exists');
      }
    }

    const catalogueUpdate =
      updateProductDto.catalogueId !== undefined ||
      updateProductDto.subCatalogueId !== undefined
        ? await this.resolveCatalogueAssignment(
            updateProductDto.catalogueId,
            updateProductDto.subCatalogueId,
          )
        : null;

    // Generate new slug if name changed
    let slug = product.slug;
    if (updateProductDto.name && updateProductDto.name !== product.name) {
      slug = this.generateSlug(updateProductDto.name);
    }

    // Normalize ctaLink: empty string -> null
    const ctaLink =
      updateProductDto.ctaLink !== undefined
        ? updateProductDto.ctaLink && String(updateProductDto.ctaLink).trim() !== ''
          ? String(updateProductDto.ctaLink).trim()
          : null
        : undefined;

    // Update product
    await this.prisma.product.update({
      where: { id },
      data: {
        ...(updateProductDto.sku !== undefined && { sku: updateProductDto.sku }),
        name: updateProductDto.name,
        tagline: updateProductDto.tagline,
        description: updateProductDto.description,
        detailedDescription: updateProductDto.detailedDescription,
        ...(updateProductDto.price !== undefined && { price: updateProductDto.price }),
        discount: updateProductDto.discount,
        brand: updateProductDto.brand,
        ...(catalogueUpdate && {
          catalogueId: catalogueUpdate.catalogueId,
          subCatalogueId: catalogueUpdate.subCatalogueId,
        }),
        isFeatured: updateProductDto.isFeatured,
        hasDetailPage: updateProductDto.hasDetailPage,
        ...(ctaLink !== undefined && { ctaLink }),
        status: updateProductDto.status,
        slug,
        updatedById: actor?.id,
      },
    });

    if (actor?.id) {
      await this.auditService.log({
        entityType: 'product',
        entityId: id,
        action: 'UPDATED',
        userId: actor.id,
        userEmail: actor.email,
        entityLabel: updateProductDto.name ?? product.name,
      });
    }

    // Update images if provided
    if (updateProductDto.images) {
      await this.prisma.productImage.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productImage.createMany({
        data: updateProductDto.images.map((url, index) => ({
          productId: id,
          url,
          order: index,
          isPrimary: index === 0,
        })),
      });
    }

    // Update specs/attributes if provided
    if (updateProductDto.specs) {
      await this.prisma.productAttribute.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productAttribute.createMany({
        data: updateProductDto.specs.map((spec) => {
          const [name, value] = spec.includes(':')
            ? spec.split(':').map((s) => s.trim())
            : ['Spec', spec];
          return { productId: id, name, value };
        }),
      });
    }

    // Update feature details if provided
    if (updateProductDto.featureDetails) {
      await this.prisma.productFeatureDetail.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productFeatureDetail.createMany({
        data: updateProductDto.featureDetails.map((fd) => ({
          productId: id,
          mode: fd.mode ?? 'imageText',
          title: fd.title ?? null,
          description: fd.description ?? null,
          image: fd.image,
          order: fd.order ?? 0,
        })),
      });
    }

    // Update specifications if provided
    if (updateProductDto.specifications !== undefined) {
      await this.prisma.productSpecification.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productSpecification.createMany({
        data: updateProductDto.specifications.map((spec, i) => ({
          productId: id,
          label: spec.label,
          value: spec.value,
          order: spec.order ?? i,
        })),
      });
    }

    // Update key features if provided
    if (updateProductDto.keyFeatures !== undefined) {
      await this.prisma.productKeyFeature.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productKeyFeature.createMany({
        data: updateProductDto.keyFeatures.map((val, i) => ({
          productId: id,
          value: val,
          order: i,
        })),
      });
    }

    return this.findOne(id, true);
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({
      where: { id },
    });

    return { message: 'Product deleted successfully' };
  }

  async duplicate(id: string) {
    const product = await this.findOne(id, true);

    const newProduct = await this.prisma.product.create({
      data: {
        name: `${product.name} (Copy)`,
        tagline: product.tagline,
        description: product.description,
        detailedDescription: product.detailedDescription,
        sku: `${product.sku}-COPY-${Date.now()}`,
        price: product.price,
        discount: product.discount,
        brand: product.brand,
        catalogueId: product.catalogueId ?? undefined,
        subCatalogueId: product.subCatalogueId ?? undefined,
        isFeatured: false,
        hasDetailPage: product.hasDetailPage,
        ctaLink: product.ctaLink ?? null,
        status: 'DRAFT',
        slug: `${product.slug}-copy-${Date.now()}`,
      },
    });

    // Copy images
    if (product.images.length > 0) {
      await this.prisma.productImage.createMany({
        data: product.images.map((img) => ({
          productId: newProduct.id,
          url: img.url,
          alt: img.alt,
          order: img.order,
          isPrimary: img.isPrimary,
        })),
      });
    }

    // Copy attributes
    if (product.attributes.length > 0) {
      await this.prisma.productAttribute.createMany({
        data: product.attributes.map((attr) => ({
          productId: newProduct.id,
          name: attr.name,
          value: attr.value,
        })),
      });
    }

    // Copy feature details
    if (product.featureDetails.length > 0) {
      await this.prisma.productFeatureDetail.createMany({
        data: product.featureDetails.map((fd) => ({
          productId: newProduct.id,
          mode: fd.mode ?? 'imageText',
          title: fd.title ?? null,
          description: fd.description ?? null,
          image: fd.image,
          order: fd.order,
        })),
      });
    }

    // Copy specifications
    if (product.specifications.length > 0) {
      await this.prisma.productSpecification.createMany({
        data: product.specifications.map((spec) => ({
          productId: newProduct.id,
          label: spec.label,
          value: spec.value,
          order: spec.order,
        })),
      });
    }

    // Copy key features (serialized as string[])
    if (product.keyFeatures.length > 0) {
      await this.prisma.productKeyFeature.createMany({
        data: product.keyFeatures.map((val, i) => ({
          productId: newProduct.id,
          value: val,
          order: i,
        })),
      });
    }

    return this.findOne(newProduct.id, true);
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /** Resolve catalogueId and subCatalogueId. At least one must be provided. */
  private async resolveCatalogueAssignment(
    catalogueId?: string,
    subCatalogueId?: string,
  ): Promise<{ catalogueId: string | null; subCatalogueId: string | null }> {
    const hasCatalogue = catalogueId != null && String(catalogueId).trim() !== '';
    const hasSubCatalogue =
      subCatalogueId != null && String(subCatalogueId).trim() !== '';

    if (!hasCatalogue && !hasSubCatalogue) {
      throw new BadRequestException(
        'At least one of catalogueId or subCatalogueId must be provided',
      );
    }

    if (hasSubCatalogue) {
      const subCatalogue = await this.prisma.subCatalogueItem.findUnique({
        where: { id: subCatalogueId },
        include: { catalogue: { select: { id: true } } },
      });
      if (!subCatalogue) {
        throw new NotFoundException('Sub catalogue item not found');
      }
      return {
        catalogueId: subCatalogue.catalogueId,
        subCatalogueId: subCatalogue.id,
      };
    }

    const catalogue = await this.prisma.catalogueItem.findUnique({
      where: { id: catalogueId },
    });
    if (!catalogue) {
      throw new NotFoundException('Catalogue item not found');
    }
    return { catalogueId: catalogue.id, subCatalogueId: null };
  }
}
