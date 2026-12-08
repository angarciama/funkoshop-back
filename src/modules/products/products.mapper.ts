import type { Category, Product } from '@prisma/client';
import type { ProductResponseDto } from './dto/product-response.dto.js';

export type ProductWithCategory = Product & { category: Category };

export function toProductResponseDto(product: ProductWithCategory): ProductResponseDto {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    priceAmount: product.priceAmount,
    imageUrl: product.imageUrl,
    active: product.active,
    categoryId: product.categoryId,
    category: {
      id: product.category.id,
      slug: product.category.slug,
      name: product.category.name,
    },
    createdAt: product.createdAt,
    createdById: product.createdById,
    updatedAt: product.updatedAt,
    updatedById: product.updatedById,
    deletedAt: product.deletedAt,
    deletedById: product.deletedById,
  };
}
