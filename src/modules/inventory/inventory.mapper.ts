import type { InventoryMovement, Product, ProductInventory } from '@prisma/client';
import type { InventoryMovementResponseDto } from './dto/inventory-movement-response.dto.js';
import type { LowStockProductDto } from './dto/low-stock-product.dto.js';
import type { ProductInventoryResponseDto } from './dto/product-inventory-response.dto.js';

export function toProductInventoryResponseDto(
  inventory: ProductInventory,
): ProductInventoryResponseDto {
  return {
    productId: inventory.productId,
    quantityOnHand: inventory.quantityOnHand,
    quantityReserved: inventory.quantityReserved,
    quantityAvailable: inventory.quantityAvailable,
    lowStockThreshold: inventory.lowStockThreshold,
  };
}

export function toInventoryMovementResponseDto(
  movement: InventoryMovement,
): InventoryMovementResponseDto {
  return {
    id: movement.id,
    productId: movement.productId,
    movementType: movement.movementType,
    quantityDelta: movement.quantityDelta,
    referenceType: movement.referenceType,
    referenceId: movement.referenceId,
    note: movement.note,
    createdAt: movement.createdAt,
    createdById: movement.createdById,
  };
}

export function toLowStockProductDto(
  product: Pick<Product, 'id' | 'name'>,
  inventory: ProductInventory,
): LowStockProductDto {
  return {
    productId: product.id,
    productName: product.name,
    quantityOnHand: inventory.quantityOnHand,
    quantityAvailable: inventory.quantityAvailable,
    lowStockThreshold: inventory.lowStockThreshold,
  };
}

/** Valores expuestos en el catálogo público de productos. */
export function stockFieldsFromInventory(inventory: ProductInventory | null | undefined): {
  stockOnHand: number;
  stockReserved: number;
  stockAvailable: number;
  inStock: boolean;
} {
  if (!inventory) {
    return {
      stockOnHand: 0,
      stockReserved: 0,
      stockAvailable: 0,
      inStock: false,
    };
  }
  return {
    stockOnHand: inventory.quantityOnHand,
    stockReserved: inventory.quantityReserved,
    stockAvailable: inventory.quantityAvailable,
    inStock: inventory.quantityAvailable > 0,
  };
}
