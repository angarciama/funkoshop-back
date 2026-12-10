import type { Category, Product, ProductInventory } from '@prisma/client';
import { stockFieldsFromInventory } from '../inventory/inventory.mapper.js';
import type { ProductResponseDto } from './dto/product-response.dto.js';

export type ProductWithCategory = Product & {
  category: Category;
  inventory?: ProductInventory | null;
};

export function toProductResponseDto(product: ProductWithCategory): ProductResponseDto {
  const stock = stockFieldsFromInventory(product.inventory);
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
    stockOnHand: stock.stockOnHand,
    stockReserved: stock.stockReserved,
    stockAvailable: stock.stockAvailable,
    inStock: stock.inStock,
    createdAt: product.createdAt,
    createdById: product.createdById,
    updatedAt: product.updatedAt,
    updatedById: product.updatedById,
    deletedAt: product.deletedAt,
    deletedById: product.deletedById,
  };
}
