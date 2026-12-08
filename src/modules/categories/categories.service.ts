import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  auditOnCreate,
  auditOnSoftDelete,
  auditOnUpdate,
} from '../../common/domain/audit.constants.js';
import {
  catalogRowWhere,
  notDeletedWhere,
  rejectReEnableWhenDeleted,
} from '../../common/domain/catalog.constants.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toCategoryResponseDto } from './categories.mapper.js';
import type { CategoryResponseDto } from './dto/category-response.dto.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CategoryResponseDto[]> {
    const categories = await this.prisma.category.findMany({
      where: catalogRowWhere,
      orderBy: { name: 'asc' },
    });
    return categories.map(toCategoryResponseDto);
  }

  async findOne(id: string): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findFirst({
      where: { id, ...catalogRowWhere },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }
    return toCategoryResponseDto(category);
  }

  async findBySlug(slug: string): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findFirst({
      where: { slug: slug.trim().toLowerCase(), ...catalogRowWhere },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }
    return toCategoryResponseDto(category);
  }

  async create(dto: CreateCategoryDto, actorId: string): Promise<CategoryResponseDto> {
    const name = dto.name.trim();
    const slug = dto.slug.trim().toLowerCase();
    try {
      const category = await this.prisma.category.create({
        data: {
          name,
          slug,
          description: dto.description?.trim() ?? '',
          ...auditOnCreate(actorId),
        },
      });
      return toCategoryResponseDto(category);
    } catch (error) {
      this.rethrowUniqueSlug(error);
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto, actorId: string): Promise<CategoryResponseDto> {
    const existing = await this.prisma.category.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!existing) {
      throw new NotFoundException('category not found');
    }

    if (dto.active !== undefined) {
      rejectReEnableWhenDeleted(existing.deleted, dto.active);
    }

    const data: Prisma.CategoryUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.slug !== undefined) {
      data.slug = dto.slug.trim().toLowerCase();
    }
    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }
    if (dto.active !== undefined) {
      data.active = dto.active;
    }
    if (Object.keys(data).length === 0) {
      return this.findOne(id);
    }
    try {
      const category = await this.prisma.category.update({
        where: { id },
        data: { ...data, ...auditOnUpdate(actorId) },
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

  async remove(id: string, actorId: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!category) {
      throw new NotFoundException('category not found');
    }

    await this.prisma.category.update({
      where: { id },
      data: auditOnSoftDelete(actorId),
    });
  }

  private rethrowUniqueSlug(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('slug already exists');
    }
  }
}
