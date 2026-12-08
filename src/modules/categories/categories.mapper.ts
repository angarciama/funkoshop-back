import type { Category } from '@prisma/client';
import type { CategoryResponseDto } from './dto/category-response.dto.js';

export function toCategoryResponseDto(category: Category): CategoryResponseDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    active: category.active,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}
