import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { catalogRowWhere } from '../../common/domain/catalog.constants.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { type CartWithItems, toCartResponseDto } from './cart.mapper.js';
import type { AddCartItemDto } from './dto/add-cart-item.dto.js';
import type { CartResponseDto } from './dto/cart-response.dto.js';
import type { UpdateCartItemDto } from './dto/update-cart-item.dto.js';

const cartInclude = {
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      product: {
        include: { inventory: true },
      },
    },
  },
} as const;

type CartDb = PrismaService | Prisma.TransactionClient;

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async getMyCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.getOrCreateCart(userId);
    return toCartResponseDto(cart);
  }

  async addItem(userId: string, dto: AddCartItemDto): Promise<CartResponseDto> {
    await this.assertPurchasableProduct(dto.productId);

    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(userId, tx);
      const existing = cart.items.find((item) => item.productId === dto.productId);
      const previousQty = existing?.quantity ?? 0;
      const nextQty = previousQty + dto.quantity;

      await this.inventory.changeReservation(tx, {
        productId: dto.productId,
        delta: dto.quantity,
        actorId: userId,
        cartId: cart.id,
        note: 'Añadir al carrito',
      });

      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: nextQty },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            productId: dto.productId,
            quantity: dto.quantity,
          },
        });
      }

      await tx.cart.update({
        where: { id: cart.id },
        data: { updatedAt: new Date() },
      });

      return this.loadCart(cart.id, tx);
    });
  }

  async updateItem(
    userId: string,
    productId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(userId, tx);
      const existing = cart.items.find((item) => item.productId === productId);
      if (!existing) {
        throw new NotFoundException('cart item not found');
      }

      const delta = dto.quantity - existing.quantity;
      if (delta !== 0) {
        await this.assertPurchasableProduct(productId, tx);
        await this.inventory.changeReservation(tx, {
          productId,
          delta,
          actorId: userId,
          cartId: cart.id,
          note: 'Actualizar cantidad en carrito',
        });
      }

      await tx.cartItem.update({
        where: { id: existing.id },
        data: { quantity: dto.quantity },
      });
      await tx.cart.update({
        where: { id: cart.id },
        data: { updatedAt: new Date() },
      });

      return this.loadCart(cart.id, tx);
    });
  }

  async removeItem(userId: string, productId: string): Promise<CartResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(userId, tx);
      const existing = cart.items.find((item) => item.productId === productId);
      if (!existing) {
        throw new NotFoundException('cart item not found');
      }

      await this.inventory.changeReservation(tx, {
        productId,
        delta: -existing.quantity,
        actorId: userId,
        cartId: cart.id,
        note: 'Quitar del carrito',
      });

      await tx.cartItem.delete({ where: { id: existing.id } });
      await tx.cart.update({
        where: { id: cart.id },
        data: { updatedAt: new Date() },
      });

      return this.loadCart(cart.id, tx);
    });
  }

  async clearCart(userId: string): Promise<CartResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.getOrCreateCart(userId, tx);
      for (const item of cart.items) {
        await this.inventory.changeReservation(tx, {
          productId: item.productId,
          delta: -item.quantity,
          actorId: userId,
          cartId: cart.id,
          note: 'Vaciar carrito',
        });
      }

      if (cart.items.length > 0) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({
          where: { id: cart.id },
          data: { updatedAt: new Date() },
        });
      }

      return this.loadCart(cart.id, tx);
    });
  }

  private async loadCart(cartId: string, db: CartDb): Promise<CartResponseDto> {
    const cart = await db.cart.findUniqueOrThrow({
      where: { id: cartId },
      include: cartInclude,
    });
    return toCartResponseDto(cart as CartWithItems);
  }

  private async getOrCreateCart(userId: string, db: CartDb = this.prisma): Promise<CartWithItems> {
    const existing = await db.cart.findUnique({
      where: { userId },
      include: cartInclude,
    });
    if (existing) {
      return existing as CartWithItems;
    }

    return db.cart.create({
      data: { user: { connect: { id: userId } } },
      include: cartInclude,
    }) as Promise<CartWithItems>;
  }

  private async assertPurchasableProduct(
    productId: string,
    db: CartDb = this.prisma,
  ): Promise<void> {
    const product = await db.product.findFirst({
      where: {
        id: productId,
        ...catalogRowWhere,
        category: catalogRowWhere,
        inventory: { isNot: null },
      },
      select: { id: true },
    });
    if (!product) {
      throw new BadRequestException('product not found or not available');
    }
  }
}
