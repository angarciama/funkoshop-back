import type { Category } from '@prisma/client';
import type { CategoryResponseDto } from './dto/category-response.dto.js';

export function toCategoryResponseDto(category: Category): CategoryResponseDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    active: category.active,
    createdById: category.createdById,
    updatedById: category.updatedById,
    deletedById: category.deletedById,
    deletedAt: category.deletedAt,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}
