import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import type { PaginatedProductsResponseDto } from './dto/paginated-products-response.dto.js';
import type { ProductResponseDto } from './dto/product-response.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import { toProductResponseDto } from './products.mapper.js';

const catalogProductWhere = {
  deletedAt: null,
  active: true,
} as const;

const catalogCategoryWhere = {
  deletedAt: null,
  active: true,
} as const;

const productInclude = { category: true } as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListProductsQueryDto): Promise<PaginatedProductsResponseDto> {
    if (query.categoryId && query.categorySlug) {
      throw new BadRequestException('use categoryId or categorySlug, not both');
    }

    const where: Prisma.ProductWhereInput = {
      ...catalogProductWhere,
      category: catalogCategoryWhere,
    };

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.categorySlug) {
      where.category = { ...catalogCategoryWhere, slug: query.categorySlug.trim().toLowerCase() };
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
        ...catalogProductWhere,
        category: catalogCategoryWhere,
      },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
    return toProductResponseDto(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    await this.assertCategoryAvailable(dto.categoryId);

    const product = await this.prisma.product.create({
      data: {
        name: dto.name.trim(),
        description: dto.description.trim(),
        priceAmount: dto.priceAmount,
        imageUrl: dto.imageUrl.trim(),
        categoryId: dto.categoryId,
        active: dto.active ?? true,
      },
      include: productInclude,
    });
    return toProductResponseDto(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.assertProductManageable(id);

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
    if (dto.active !== undefined) {
      data.active = dto.active;
    }
    if (dto.categoryId !== undefined) {
      data.category = { connect: { id: dto.categoryId } };
    }

    if (Object.keys(data).length === 0) {
      return this.findOneForAdmin(id);
    }

    try {
      const product = await this.prisma.product.update({
        where: { id },
        data,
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

  async remove(id: string): Promise<void> {
    await this.assertProductManageable(id);
    await this.prisma.product.update({
      where: { id },
      data: {
        active: false,
        deletedAt: new Date(),
      },
    });
  }

  private async findOneForAdmin(id: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
    return toProductResponseDto(product);
  }

  private async assertProductManageable(id: string): Promise<void> {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
  }

  private async assertCategoryAvailable(categoryId: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, ...catalogCategoryWhere },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException('category not found or not available');
    }
  }
}
