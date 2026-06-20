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
import { BULK_CATALOGUE_ID_RE } from './bulk/bulk-import-patterns';
import { parseFirstSheetToRows } from './bulk/parse-bulk-xlsx';
import {
  buildFeatureDetailsFromRow,
  buildKeyFeaturesFromRow,
  buildSpecificationsFromRow,
  getCell,
} from './bulk/map-row-parts';

type AuditUser = { id: string; email?: string; firstName?: string; lastName?: string } | undefined;

export type ProductBulkImportResult = {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
};

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) { }

  private serializeProduct<T extends {
    price?: unknown;
    discount?: unknown;
    rating?: unknown;
    keyFeatures?: Array<{ value: string; order?: number }>;
    colors?: Array<{ price?: unknown }>;
    osOptions?: Array<{ price?: unknown }>;
    variations?: Array<{ linkedProduct?: any }>;
    models?: Array<{ linkedProduct?: any }>;
  }>(product: T): Omit<T, 'keyFeatures'> & { keyFeatures: string[] } {
    const kf = product.keyFeatures;
    const keyFeatures = Array.isArray(kf)
      ? [...kf].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((x) => x.value)
      : [];
    const colors = Array.isArray((product as any).colors)
      ? (product as any).colors.map((c) => ({
        ...c,
        price: c.price != null ? Number(c.price) : null,
      }))
      : undefined;
    const osOptions = Array.isArray((product as any).osOptions)
      ? (product as any).osOptions.map((o) => ({
        ...o,
        price: o.price != null ? Number(o.price) : null,
      }))
      : undefined;
    const variations = Array.isArray((product as any).variations)
      ? (product as any).variations.map((v) => {
        if (v.linkedProduct) {
          return {
            ...v,
            linkedProduct: this.serializeProduct(v.linkedProduct),
          };
        }
        return v;
      })
      : undefined;
    const models = Array.isArray((product as any).models)
      ? (product as any).models.map((m) => {
        if (m.linkedProduct) {
          return {
            ...m,
            linkedProduct: this.serializeProduct(m.linkedProduct),
          };
        }
        return m;
      })
      : undefined;
    return {
      ...product,
      price: product.price != null ? Number(product.price) : product.price,
      discount: product.discount != null ? Number(product.discount) : product.discount,
      rating: product.rating != null ? Number(product.rating) : product.rating,
      keyFeatures,
      ...(colors && { colors }),
      ...(osOptions && { osOptions }),
      ...(variations && { variations }),
      ...(models && { models }),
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
        isActive: createProductDto.isActive ?? true,
        canPurchase: createProductDto.canPurchase ?? true,
        showStockOut: createProductDto.showStockOut ?? true,
        refundable: createProductDto.refundable ?? true,
        hideFromShop: createProductDto.hideFromShop ?? false,
        variationLabel: createProductDto.variationLabel || null,
        variationLayout: createProductDto.variationLayout || 'BUTTONS',
        modelLabel: createProductDto.modelLabel || null,
        modelLayout: createProductDto.modelLayout || 'BUTTONS',
        colorLayout: createProductDto.colorLayout || 'CARDS',
        osLayout: createProductDto.osLayout || 'BUTTONS',
        images: {
          create: (createProductDto.images || []).map((url, index) => ({
            url,
            order: index,
            isPrimary: index === 0,
          })),
        },
        attributes: {
          create: (createProductDto.specs || []).map((spec) => {
            const t = String(spec).trim();
            const ci = t.indexOf(':');
            const name = ci === -1 ? 'Spec' : t.slice(0, ci).trim() || 'Spec';
            const value = ci === -1 ? t : t.slice(ci + 1).trim();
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
        variations: {
          create: (createProductDto.variations || []).map((v) => ({
            label: v.label,
            linkedProductId: v.linkedProductId,
          })),
        },
        models: {
          create: (createProductDto.models || []).map((m) => ({
            label: m.label,
            linkedProductId: m.linkedProductId,
          })),
        },
        colors: {
          create: (createProductDto.colors || []).map((c) => ({
            color: c.color,
            image: c.image || null,
            price: c.price != null ? c.price : null,
            stock: c.stock ?? 0,
          })),
        },
        osOptions: {
          create: (createProductDto.osOptions || []).map((o) => ({
            name: o.name,
            image: o.image || null,
            price: o.price != null ? o.price : null,
            stock: o.stock ?? 0,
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
        variations: {
          include: {
            linkedProduct: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
              },
            },
          },
        },
        models: {
          include: {
            linkedProduct: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
              },
            },
          },
        },
        colors: true,
        osOptions: true,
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

    // Public API: filter by PUBLISHED or COMING_SOON and hideFromShop: false
    if (!query.isAdmin) {
      andConditions.push({ status: { in: ['PUBLISHED', 'COMING_SOON'] } });
      andConditions.push({ hideFromShop: false });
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
        variations: {
          include: {
            linkedProduct: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                discount: true,
                status: true,
                canPurchase: true,
                showStockOut: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
                colors: true,
                osOptions: true,
              },
            },
          },
        },
        linkedVariations: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                discount: true,
                status: true,
                canPurchase: true,
                showStockOut: true,
                variationLabel: true,
                variationLayout: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
                colors: true,
                osOptions: true,
                variations: {
                  include: {
                    linkedProduct: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                        price: true,
                        discount: true,
                        status: true,
                        canPurchase: true,
                        showStockOut: true,
                        images: { orderBy: { order: 'asc' }, take: 1 },
                        colors: true,
                        osOptions: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        models: {
          include: {
            linkedProduct: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                discount: true,
                status: true,
                canPurchase: true,
                showStockOut: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
                colors: true,
                osOptions: true,
              },
            },
          },
        },
        linkedModels: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                discount: true,
                status: true,
                canPurchase: true,
                showStockOut: true,
                modelLabel: true,
                modelLayout: true,
                images: { orderBy: { order: 'asc' }, take: 1 },
                colors: true,
                osOptions: true,
                models: {
                  include: {
                    linkedProduct: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                        price: true,
                        discount: true,
                        status: true,
                        canPurchase: true,
                        showStockOut: true,
                        images: { orderBy: { order: 'asc' }, take: 1 },
                        colors: true,
                        osOptions: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        colors: true,
        osOptions: true,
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

    // Resolve variations & models bidirectionally
    let variationLabel = product.variationLabel;
    let variationLayout = product.variationLayout;
    let modelLabel = product.modelLabel;
    let modelLayout = product.modelLayout;

    const resolvedVariations: any[] = [...(product.variations || [])];
    if ((product as any).linkedVariations && (product as any).linkedVariations.length > 0) {
      for (const lv of (product as any).linkedVariations) {
        if (!variationLabel) {
          variationLabel = lv.label; // Label of this linked product as defined by the parent
        }
        if (lv.product) {
          // Always inherit variation layout configuration from the parent product
          variationLayout = lv.product.variationLayout;
          // Add parent itself as a variation option
          resolvedVariations.push({
            id: lv.id,
            label: lv.product.variationLabel || 'Current',
            linkedProductId: lv.product.id,
            linkedProduct: {
              id: lv.product.id,
              name: lv.product.name,
              slug: lv.product.slug,
              price: lv.product.price,
              discount: lv.product.discount,
              status: lv.product.status,
              canPurchase: lv.product.canPurchase,
              showStockOut: lv.product.showStockOut,
              images: lv.product.images,
              colors: lv.product.colors,
              osOptions: lv.product.osOptions,
            },
          });

          // Add parent's other children as variation options
          if (lv.product.variations) {
            for (const sv of lv.product.variations) {
              if (sv.linkedProductId !== product.id) {
                resolvedVariations.push({
                  id: sv.id,
                  label: sv.label,
                  linkedProductId: sv.linkedProductId,
                  linkedProduct: sv.linkedProduct,
                });
              }
            }
          }
        }
      }
    }

    // Deduplicate resolvedVariations by linkedProductId
    const seenVar = new Set<string>();
    const finalVariations: any[] = [];
    for (const v of resolvedVariations) {
      if (v.linkedProductId && v.linkedProductId !== product.id && !seenVar.has(v.linkedProductId)) {
        seenVar.add(v.linkedProductId);
        finalVariations.push(v);
      }
    }

    const resolvedModels: any[] = [...(product.models || [])];
    if ((product as any).linkedModels && (product as any).linkedModels.length > 0) {
      for (const lm of (product as any).linkedModels) {
        if (!modelLabel) {
          modelLabel = lm.label; // Label of this linked product as defined by the parent
        }
        if (lm.product) {
          // Always inherit model layout configuration from the parent product
          modelLayout = lm.product.modelLayout;
          // Add parent itself as a model option
          resolvedModels.push({
            id: lm.id,
            label: lm.product.modelLabel || 'Current',
            linkedProductId: lm.product.id,
            linkedProduct: {
              id: lm.product.id,
              name: lm.product.name,
              slug: lm.product.slug,
              price: lm.product.price,
              discount: lm.product.discount,
              status: lm.product.status,
              canPurchase: lm.product.canPurchase,
              showStockOut: lm.product.showStockOut,
              images: lm.product.images,
              colors: lm.product.colors,
              osOptions: lm.product.osOptions,
            },
          });

          // Add parent's other children as model options
          if (lm.product.models) {
            for (const sm of lm.product.models) {
              if (sm.linkedProductId !== product.id) {
                resolvedModels.push({
                  id: sm.id,
                  label: sm.label,
                  linkedProductId: sm.linkedProductId,
                  linkedProduct: sm.linkedProduct,
                });
              }
            }
          }
        }
      }
    }

    // Deduplicate resolvedModels by linkedProductId
    const seenMod = new Set<string>();
    const finalModels: any[] = [];
    for (const m of resolvedModels) {
      if (m.linkedProductId && m.linkedProductId !== product.id && !seenMod.has(m.linkedProductId)) {
        seenMod.add(m.linkedProductId);
        finalModels.push(m);
      }
    }

    const enrichedProduct = {
      ...product,
      variationLabel,
      variationLayout,
      modelLabel,
      modelLayout,
      variations: finalVariations,
      models: finalModels,
    };

    const audit = this.includeAuditUser(enrichedProduct);
    return { ...this.serializeProduct(enrichedProduct), createdBy: audit.createdBy, updatedBy: audit.updatedBy };
  }

  async update(id: string, updateProductDto: UpdateProductDto, actor?: AuditUser) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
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
        ...(updateProductDto.isActive !== undefined && { isActive: updateProductDto.isActive }),
        ...(updateProductDto.canPurchase !== undefined && { canPurchase: updateProductDto.canPurchase }),
        ...(updateProductDto.showStockOut !== undefined && { showStockOut: updateProductDto.showStockOut }),
        ...(updateProductDto.refundable !== undefined && { refundable: updateProductDto.refundable }),
        ...(updateProductDto.hideFromShop !== undefined && { hideFromShop: updateProductDto.hideFromShop }),
        ...(updateProductDto.variationLabel !== undefined && { variationLabel: updateProductDto.variationLabel }),
        ...(updateProductDto.variationLayout !== undefined && { variationLayout: updateProductDto.variationLayout }),
        ...(updateProductDto.modelLabel !== undefined && { modelLabel: updateProductDto.modelLabel }),
        ...(updateProductDto.modelLayout !== undefined && { modelLayout: updateProductDto.modelLayout }),
        ...(updateProductDto.colorLayout !== undefined && { colorLayout: updateProductDto.colorLayout }),
        ...(updateProductDto.osLayout !== undefined && { osLayout: updateProductDto.osLayout }),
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
          const t = String(spec).trim();
          const ci = t.indexOf(':');
          const name = ci === -1 ? 'Spec' : t.slice(0, ci).trim() || 'Spec';
          const value = ci === -1 ? t : t.slice(ci + 1).trim();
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

    // Update variations if provided
    if (updateProductDto.variations !== undefined) {
      await this.prisma.productVariation.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productVariation.createMany({
        data: updateProductDto.variations.map((v) => ({
          productId: id,
          label: v.label,
          linkedProductId: v.linkedProductId,
        })),
      });
    }

    // Update models if provided
    if (updateProductDto.models !== undefined) {
      await this.prisma.productModelVariation.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productModelVariation.createMany({
        data: updateProductDto.models.map((m) => ({
          productId: id,
          label: m.label,
          linkedProductId: m.linkedProductId,
        })),
      });
    }

    // Update colors if provided
    if (updateProductDto.colors !== undefined) {
      await this.prisma.productColorVariation.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productColorVariation.createMany({
        data: updateProductDto.colors.map((c) => ({
          productId: id,
          color: c.color,
          image: c.image || null,
          price: c.price != null ? c.price : null,
          stock: c.stock ?? 0,
        })),
      });
    }

    // Update OS options if provided
    if (updateProductDto.osOptions !== undefined) {
      await this.prisma.productOsVariation.deleteMany({
        where: { productId: id },
      });

      await this.prisma.productOsVariation.createMany({
        data: updateProductDto.osOptions.map((o) => ({
          productId: id,
          name: o.name,
          image: o.image || null,
          price: o.price != null ? o.price : null,
          stock: o.stock ?? 0,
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
        isActive: product.isActive,
        canPurchase: product.canPurchase,
        showStockOut: product.showStockOut,
        refundable: product.refundable,
        hideFromShop: product.hideFromShop,
        variationLabel: product.variationLabel,
        variationLayout: product.variationLayout,
        modelLabel: product.modelLabel,
        modelLayout: product.modelLayout,
        colorLayout: product.colorLayout,
        osLayout: product.osLayout,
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

    // Copy variations
    if (product.variations && product.variations.length > 0) {
      await this.prisma.productVariation.createMany({
        data: product.variations.map((v) => ({
          productId: newProduct.id,
          label: v.label,
          linkedProductId: v.linkedProductId,
        })),
      });
    }

    // Copy models
    if (product.models && product.models.length > 0) {
      await this.prisma.productModelVariation.createMany({
        data: product.models.map((m) => ({
          productId: newProduct.id,
          label: m.label,
          linkedProductId: m.linkedProductId,
        })),
      });
    }

    // Copy colors
    if (product.colors && product.colors.length > 0) {
      await this.prisma.productColorVariation.createMany({
        data: product.colors.map((c) => ({
          productId: newProduct.id,
          color: c.color,
          image: c.image,
          price: c.price,
          stock: c.stock,
        })),
      });
    }

    // Copy OS options
    if (product.osOptions && product.osOptions.length > 0) {
      await this.prisma.productOsVariation.createMany({
        data: product.osOptions.map((o) => ({
          productId: newProduct.id,
          name: o.name,
          image: o.image,
          price: o.price,
          stock: o.stock,
        })),
      });
    }

    return this.findOne(newProduct.id, true);
  }

  /**
   * Import products from the first sheet of an .xlsx / .xls file.
   * See `src/products/bulk/bulk-import-patterns.ts` and `docs/product-bulk-import.example.csv`.
   */
  async bulkImportFromExcelBuffer(
    buffer: Buffer,
    actor?: AuditUser,
    originalname?: string,
  ): Promise<ProductBulkImportResult> {
    const sheetRows = parseFirstSheetToRows(buffer, originalname);
    const out: ProductBulkImportResult = { created: 0, failed: 0, errors: [] };

    for (const { excelRow, cells } of sheetRows) {
      const name = getCell(cells, 'name');
      const sku = getCell(cells, 'sku');
      if (!name && !sku) {
        out.failed++;
        out.errors.push({
          row: excelRow,
          message: 'Row has no name or sku; skipped.',
        });
        continue;
      }
      if (!name || !sku) {
        out.failed++;
        out.errors.push({ row: excelRow, message: 'name and sku are both required' });
        continue;
      }
      const skuKey = sku.trim();

      const catVal = getCell(cells, 'catalogue') || undefined;
      const subVal = getCell(cells, 'sub_catalogue') || undefined;
      if (!catVal && !subVal) {
        out.failed++;
        out.errors.push({
          row: excelRow,
          message: 'Set catalogue and/or sub_catalogue (id or title).',
        });
        continue;
      }

      try {
        const { catalogueId, subCatalogueId } = await this.resolveCatalogueForBulk(
          catVal,
          subVal,
        );

        const st = this.parseStatusForBulk(getCell(cells, 'status'));
        const priceStr = getCell(cells, 'price');
        let price: number | null = null;
        if (priceStr) {
          const p = Number(priceStr);
          if (Number.isNaN(p) || p < 0) {
            out.failed++;
            out.errors.push({ row: excelRow, message: 'Invalid price' });
            continue;
          }
          price = p;
        }

        const discountS = getCell(cells, 'discount');
        const discount = discountS ? Number(discountS) : 0;
        if (discountS && (Number.isNaN(discount) || discount < 0 || discount > 100)) {
          out.failed++;
          out.errors.push({ row: excelRow, message: 'Invalid discount (use 0–100)' });
          continue;
        }

        const specifications = buildSpecificationsFromRow(cells);
        const keyFeatures = buildKeyFeaturesFromRow(cells);
        const fdParts = buildFeatureDetailsFromRow(cells);

        const isFeatured = this.parseOptionalBool(getCell(cells, 'is_featured'));
        const hasDetailPage = this.parseOptionalBool(getCell(cells, 'has_detail_page'));
        const cta = getCell(cells, 'cta_link') || undefined;

        const createDto: CreateProductDto = {
          name: name.trim(),
          sku: skuKey,
          price,
          discount: discount || 0,
          brand: getCell(cells, 'brand') || undefined,
          tagline: getCell(cells, 'tagline') || undefined,
          description: getCell(cells, 'description') || undefined,
          detailedDescription: getCell(cells, 'detailed_description') || undefined,
          status: st,
          isFeatured: isFeatured !== undefined ? isFeatured : false,
          hasDetailPage: hasDetailPage !== undefined ? hasDetailPage : true,
          ctaLink: cta,
          images: [],
          specifications: specifications.length ? specifications : undefined,
          keyFeatures: keyFeatures.length ? keyFeatures : undefined,
          featureDetails: undefined,
        };

        if (subCatalogueId) {
          createDto.subCatalogueId = subCatalogueId;
          createDto.catalogueId = undefined;
        } else {
          createDto.catalogueId = catalogueId ?? undefined;
          createDto.subCatalogueId = undefined;
        }

        const created = await this.create(createDto, actor);
        const id = (created as { id: string }).id;
        if (fdParts.length) {
          await this.prisma.productFeatureDetail.createMany({
            data: fdParts.map((fd) => ({
              productId: id,
              mode: fd.mode,
              title: fd.title ?? null,
              description: fd.description ?? null,
              image: null,
              order: fd.order,
            })),
          });
        }
        out.created++;
      } catch (err: unknown) {
        out.failed++;
        const e = err as { code?: string; message?: string; meta?: { target?: string[] } };
        let message = e?.message || 'Unknown error';
        if (e?.code === 'P2002') {
          const target = (e as { meta?: { target?: string[] } })?.meta?.target;
          const field = target?.[0] || 'field';
          message = `Duplicate ${field} (conflicts with existing data or another row).`;
        }
        out.errors.push({ row: excelRow, message: String(message) });
      }
    }
    return out;
  }

  private parseStatusForBulk(
    s: string,
  ): 'DRAFT' | 'PUBLISHED' | 'COMING_SOON' {
    const t = s.trim().toUpperCase();
    if (t === 'PUBLISHED' || t === 'DRAFT' || t === 'COMING_SOON') {
      return t;
    }
    return 'DRAFT';
  }

  private parseOptionalBool(s: string): boolean | undefined {
    const t = s.trim().toLowerCase();
    if (!t) {
      return undefined;
    }
    if (['1', 'y', 'yes', 'true'].includes(t)) {
      return true;
    }
    if (['0', 'n', 'no', 'false'].includes(t)) {
      return false;
    }
    return undefined;
  }

  /**
   * Resolves by catalogue / sub id (UUID) or by title (case-insensitive).
   * If `sub` is a title and multiple matches exist, the `catalogue` column must disambiguate.
   */
  private async resolveCatalogueForBulk(
    catalogueVal?: string,
    subVal?: string,
  ): Promise<{ catalogueId: string | null; subCatalogueId: string | null }> {
    const cat = catalogueVal?.trim() || '';
    const sub = subVal?.trim() || '';
    if (!cat && !sub) {
      throw new BadRequestException('At least one of catalogue or sub_catalogue is required');
    }
    if (sub) {
      if (BULK_CATALOGUE_ID_RE.test(sub)) {
        return this.resolveCatalogueAssignment(undefined, sub);
      }
      if (cat) {
        let parentId: string;
        if (BULK_CATALOGUE_ID_RE.test(cat)) {
          const c = await this.prisma.catalogueItem.findUnique({ where: { id: cat } });
          if (!c) {
            throw new NotFoundException(`Catalogue not found: ${cat}`);
          }
          parentId = c.id;
        } else {
          const c = await this.prisma.catalogueItem.findFirst({
            where: { title: { equals: cat, mode: 'insensitive' } },
          });
          if (!c) {
            throw new NotFoundException(`Catalogue not found: ${cat}`);
          }
          parentId = c.id;
        }
        const subRow = await this.prisma.subCatalogueItem.findFirst({
          where: {
            catalogueId: parentId,
            title: { equals: sub, mode: 'insensitive' },
          },
        });
        if (!subRow) {
          throw new NotFoundException(
            `Sub catalogue "${sub}" not found under the given catalogue`,
          );
        }
        return { catalogueId: parentId, subCatalogueId: subRow.id };
      }
      const allSub = await this.prisma.subCatalogueItem.findMany({
        where: { title: { equals: sub, mode: 'insensitive' } },
      });
      if (allSub.length === 0) {
        throw new NotFoundException(`Sub catalogue not found: ${sub}`);
      }
      if (allSub.length > 1) {
        throw new BadRequestException(
          'Multiple sub catalogues use this title. Set the catalogue column to the parent (id or title) to disambiguate.',
        );
      }
      return { catalogueId: allSub[0].catalogueId, subCatalogueId: allSub[0].id };
    }
    if (BULK_CATALOGUE_ID_RE.test(cat)) {
      return this.resolveCatalogueAssignment(cat, undefined);
    }
    const c = await this.prisma.catalogueItem.findFirst({
      where: { title: { equals: cat, mode: 'insensitive' } },
    });
    if (!c) {
      throw new NotFoundException(`Catalogue not found: ${cat}`);
    }
    return { catalogueId: c.id, subCatalogueId: null };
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
