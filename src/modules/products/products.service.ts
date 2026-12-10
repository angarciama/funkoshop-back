import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { auditOnCreate, auditOnUpdate } from '../../common/domain/audit.constants.js';
import { catalogRowWhere, notDeletedWhere } from '../../common/domain/catalog.constants.js';
import {
  disableCatalogRow,
  enableCatalogRow,
  softDeleteCatalogRow,
} from '../../common/domain/catalog-lifecycle.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import type { PaginatedProductsResponseDto } from './dto/paginated-products-response.dto.js';
import type { ProductResponseDto } from './dto/product-response.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import { toProductResponseDto } from './products.mapper.js';

const productInclude = { category: true, inventory: true } as const;

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async findAll(query: ListProductsQueryDto): Promise<PaginatedProductsResponseDto> {
    if (query.categoryId && query.categorySlug) {
      throw new BadRequestException('use categoryId or categorySlug, not both');
    }

    const where: Prisma.ProductWhereInput = {
      ...catalogRowWhere,
      category: catalogRowWhere,
    };

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.categorySlug) {
      where.category = { ...catalogRowWhere, slug: query.categorySlug.trim().toLowerCase() };
    }
    if (query.inStock === true) {
      where.inventory = { quantityAvailable: { gt: 0 } };
    }
    if (query.inStock === false) {
      where.OR = [{ inventory: { is: null } }, { inventory: { quantityAvailable: { lte: 0 } } }];
    }

    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: productInclude,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map(toProductResponseDto),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(id: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        ...catalogRowWhere,
        category: catalogRowWhere,
      },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
    return toProductResponseDto(product);
  }

  async create(dto: CreateProductDto, actorId: string): Promise<ProductResponseDto> {
    await this.assertCategoryAvailable(dto.categoryId);

    const initialStock = dto.initialStock ?? 0;

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: dto.name.trim(),
          description: dto.description.trim(),
          priceAmount: dto.priceAmount,
          imageUrl: dto.imageUrl.trim(),
          active: dto.active ?? true,
          category: { connect: { id: dto.categoryId } },
          ...auditOnCreate(actorId),
        },
      });
      await this.inventory.createForProduct(tx, created.id, actorId, initialStock);
      return tx.product.findFirstOrThrow({
        where: { id: created.id },
        include: productInclude,
      });
    });
    return toProductResponseDto(product);
  }

  async update(id: string, dto: UpdateProductDto, actorId: string): Promise<ProductResponseDto> {
    const existing = await this.prisma.product.findFirst({
      where: { id, ...notDeletedWhere },
      include: productInclude,
    });
    if (!existing) {
      throw new NotFoundException('product not found');
    }

    if (dto.categoryId !== undefined) {
      await this.assertCategoryAvailable(dto.categoryId);
    }

    const data: Prisma.ProductUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }
    if (dto.priceAmount !== undefined) {
      data.priceAmount = dto.priceAmount;
    }
    if (dto.imageUrl !== undefined) {
      data.imageUrl = dto.imageUrl.trim();
    }
    if (dto.categoryId !== undefined) {
      data.category = { connect: { id: dto.categoryId } };
    }

    if (Object.keys(data).length === 0) {
      return toProductResponseDto(existing);
    }

    try {
      const product = await this.prisma.product.update({
        where: { id },
        data: { ...data, ...auditOnUpdate(actorId) },
        include: productInclude,
      });
      return toProductResponseDto(product);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('product not found');
      }
      throw error;
    }
  }

  async enable(id: string, actorId: string): Promise<ProductResponseDto> {
    const product = await enableCatalogRow(this.prisma.product, id, actorId, 'product not found');
    return this.toProductWithCategory(product.id);
  }

  async disable(id: string, actorId: string): Promise<ProductResponseDto> {
    const product = await disableCatalogRow(this.prisma.product, id, actorId, 'product not found');
    return this.toProductWithCategory(product.id);
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    await softDeleteCatalogRow(this.prisma.product, id, actorId, 'product not found');
  }

  private async toProductWithCategory(id: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, ...notDeletedWhere },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
    return toProductResponseDto(product);
  }

  private async assertCategoryAvailable(categoryId: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, ...catalogRowWhere },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException('category not found or not available');
    }
  }
}
