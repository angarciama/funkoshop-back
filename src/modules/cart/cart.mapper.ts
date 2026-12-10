import type { Cart, CartItem, Product, ProductInventory } from '@prisma/client';
import { stockFieldsFromInventory } from '../inventory/inventory.mapper.js';
import type { CartItemResponseDto } from './dto/cart-item-response.dto.js';
import type { CartResponseDto } from './dto/cart-response.dto.js';

export type CartItemWithProduct = CartItem & {
  product: Product & { inventory: ProductInventory | null };
};

export type CartWithItems = Cart & { items: CartItemWithProduct[] };

export function toCartItemResponseDto(item: CartItemWithProduct): CartItemResponseDto {
  const stock = stockFieldsFromInventory(item.product.inventory);
  return {
    id: item.id,
    productId: item.productId,
    quantity: item.quantity,
    lineTotalAmount: item.product.priceAmount * item.quantity,
    product: {
      id: item.product.id,
      name: item.product.name,
      priceAmount: item.product.priceAmount,
      imageUrl: item.product.imageUrl,
      inStock: stock.inStock,
      stockAvailable: stock.stockAvailable,
    },
  };
}

export function toCartResponseDto(cart: CartWithItems): CartResponseDto {
  const items = cart.items.map(toCartItemResponseDto);
  return {
    id: cart.id,
    items,
    subtotalAmount: items.reduce((sum, line) => sum + line.lineTotalAmount, 0),
    itemCount: items.reduce((sum, line) => sum + line.quantity, 0),
    updatedAt: cart.updatedAt,
  };
}
