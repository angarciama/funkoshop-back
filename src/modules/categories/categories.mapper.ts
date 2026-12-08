import type { Category } from '@prisma/client';
import type { CategoryResponseDto } from './dto/category-response.dto.js';

export function toCategoryResponseDto(category: Category): CategoryResponseDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    active: category.active,
    createdAt: category.createdAt,
    createdById: category.createdById,
    updatedAt: category.updatedAt,
    updatedById: category.updatedById,
    deletedAt: category.deletedAt,
    deletedById: category.deletedById,
  };
}
