import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toCategoryResponseDto } from './categories.mapper.js';
import type { CategoryResponseDto } from './dto/category-response.dto.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

/** Visible en catálogo público. */
const catalogWhere = {
  deletedAt: null,
  active: true,
} as const;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CategoryResponseDto[]> {
    const categories = await this.prisma.category.findMany({
      where: catalogWhere,
      orderBy: { name: 'asc' },
    });
    return categories.map(toCategoryResponseDto);
  }

  async findOne(id: string): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findFirst({
      where: { id, ...catalogWhere },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }
    return toCategoryResponseDto(category);
  }

  async findBySlug(slug: string): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findFirst({
      where: { slug: slug.trim().toLowerCase(), ...catalogWhere },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }
    return toCategoryResponseDto(category);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    const name = dto.name.trim();
    const slug = dto.slug.trim().toLowerCase();
    try {
      const category = await this.prisma.category.create({
        data: { name, slug },
      });
      return toCategoryResponseDto(category);
    } catch (error) {
      this.rethrowUniqueSlug(error);
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    await this.assertNotSoftDeleted(id);

    const data: Prisma.CategoryUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.slug !== undefined) {
      data.slug = dto.slug.trim().toLowerCase();
    }
    if (Object.keys(data).length === 0) {
      return this.findOne(id);
    }
    try {
      const category = await this.prisma.category.update({
        where: { id },
        data,
      });
      return toCategoryResponseDto(category);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('category not found');
      }
      this.rethrowUniqueSlug(error);
      throw error;
    }
  }

  /** Soft delete: `active = false`, `deleted_at = now()` (no borrado físico). */
  async remove(id: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }

    await this.prisma.category.update({
      where: { id },
      data: {
        active: false,
        deletedAt: new Date(),
      },
    });
  }

  private async assertNotSoftDeleted(id: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }
  }

  private rethrowUniqueSlug(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('slug already exists');
    }
  }
}
