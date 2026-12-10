import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { auditOnCreate, auditOnUpdate } from '../../common/domain/audit.constants.js';
import { notDeletedWhere } from '../../common/domain/catalog.constants.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateInventoryAdjustmentDto } from './dto/create-inventory-adjustment.dto.js';
import type { CreateInventoryReceiptDto } from './dto/create-inventory-receipt.dto.js';
import type { ListInventoryMovementsQueryDto } from './dto/list-inventory-movements-query.dto.js';
import type { LowStockResponseDto } from './dto/low-stock-response.dto.js';
import type { PaginatedInventoryMovementsResponseDto } from './dto/paginated-inventory-movements-response.dto.js';
import type { ProductInventoryResponseDto } from './dto/product-inventory-response.dto.js';
import {
  INVENTORY_REFERENCE_CART,
  INVENTORY_REFERENCE_MANUAL,
  type InventoryMovementType,
} from './inventory.constants.js';
import {
  toInventoryMovementResponseDto,
  toLowStockProductDto,
  toProductInventoryResponseDto,
} from './inventory.mapper.js';
import type { InventoryDb } from './inventory.types.js';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createForProduct(
    db: InventoryDb,
    productId: string,
    actorId: string,
    initialStock = 0,
  ): Promise<void> {
    if (initialStock < 0) {
      throw new BadRequestException('initialStock must be >= 0');
    }

    await db.productInventory.create({
      data: {
        quantityOnHand: initialStock,
        quantityReserved: 0,
        product: { connect: { id: productId } },
        ...auditOnCreate(actorId),
      },
    });

    if (initialStock > 0) {
      await this.recordMovement(db, {
        productId,
        movementType: 'receipt',
        quantityDelta: initialStock,
        referenceType: INVENTORY_REFERENCE_MANUAL,
        note: 'Stock inicial al crear producto',
        actorId,
      });
    }
  }

  async findByProductId(productId: string): Promise<ProductInventoryResponseDto> {
    await this.assertProductExists(productId);
    const inventory = await this.prisma.productInventory.findUnique({
      where: { productId },
    });
    if (!inventory) {
      throw new NotFoundException('inventory not found for product');
    }
    return toProductInventoryResponseDto(inventory);
  }

  async listMovements(
    query: ListInventoryMovementsQueryDto,
  ): Promise<PaginatedInventoryMovementsResponseDto> {
    const where: Prisma.InventoryMovementWhereInput = {};
    if (query.productId) {
      where.productId = query.productId;
    }
    if (query.movementType) {
      where.movementType = query.movementType;
    }

    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      this.prisma.inventoryMovement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.inventoryMovement.count({ where }),
    ]);

    return {
      data: rows.map(toInventoryMovementResponseDto),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async listLowStock(): Promise<LowStockResponseDto> {
    const rows = await this.prisma.productInventory.findMany({
      where: { product: notDeletedWhere },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { quantityAvailable: 'asc' },
    });

    const low = rows.filter((row) => {
      if (row.lowStockThreshold !== null) {
        return row.quantityAvailable <= row.lowStockThreshold;
      }
      return row.quantityAvailable === 0;
    });

    return {
      data: low.map((row) => toLowStockProductDto(row.product, row)),
    };
  }

  async adjust(
    productId: string,
    dto: CreateInventoryAdjustmentDto,
    actorId: string,
  ): Promise<ProductInventoryResponseDto> {
    if (dto.quantityDelta === 0) {
      throw new BadRequestException('quantityDelta must not be 0');
    }

    return this.prisma.$transaction(async (tx) => {
      const inventory = await this.lockInventory(tx, productId);
      const nextOnHand = inventory.quantityOnHand + dto.quantityDelta;
      if (nextOnHand < 0) {
        throw new BadRequestException('insufficient stock for adjustment');
      }
      if (nextOnHand < inventory.quantityReserved) {
        throw new BadRequestException('adjustment would leave less stock than reserved units');
      }

      const updated = await tx.productInventory.update({
        where: { productId },
        data: {
          quantityOnHand: nextOnHand,
          ...auditOnUpdate(actorId),
        },
      });

      await this.recordMovement(tx, {
        productId,
        movementType: 'adjustment',
        quantityDelta: dto.quantityDelta,
        referenceType: INVENTORY_REFERENCE_MANUAL,
        note: dto.note?.trim() ?? '',
        actorId,
      });

      return toProductInventoryResponseDto(updated);
    });
  }

  /** Positivo reserva más unidades; negativo libera reserva (carrito). */
  async changeReservation(
    db: InventoryDb,
    input: {
      productId: string;
      delta: number;
      actorId: string;
      cartId: string;
      note?: string;
    },
  ): Promise<void> {
    if (input.delta === 0) {
      return;
    }

    const inventory = await this.lockInventory(db, input.productId);

    if (input.delta > 0) {
      if (inventory.quantityAvailable < input.delta) {
        throw new BadRequestException('insufficient stock');
      }
      await db.productInventory.update({
        where: { productId: input.productId },
        data: {
          quantityReserved: inventory.quantityReserved + input.delta,
          ...auditOnUpdate(input.actorId),
        },
      });
      await this.recordMovement(db, {
        productId: input.productId,
        movementType: 'reserve',
        quantityDelta: input.delta,
        referenceType: INVENTORY_REFERENCE_CART,
        referenceId: input.cartId,
        note: input.note?.trim() ?? '',
        actorId: input.actorId,
      });
      return;
    }

    const releaseQty = -input.delta;
    if (inventory.quantityReserved < releaseQty) {
      throw new BadRequestException('invalid reservation release');
    }
    await db.productInventory.update({
      where: { productId: input.productId },
      data: {
        quantityReserved: inventory.quantityReserved - releaseQty,
        ...auditOnUpdate(input.actorId),
      },
    });
    await this.recordMovement(db, {
      productId: input.productId,
      movementType: 'release',
      quantityDelta: -releaseQty,
      referenceType: INVENTORY_REFERENCE_CART,
      referenceId: input.cartId,
      note: input.note?.trim() ?? '',
      actorId: input.actorId,
    });
  }

  async receipt(
    productId: string,
    dto: CreateInventoryReceiptDto,
    actorId: string,
  ): Promise<ProductInventoryResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const inventory = await this.lockInventory(tx, productId);
      const updated = await tx.productInventory.update({
        where: { productId },
        data: {
          quantityOnHand: inventory.quantityOnHand + dto.quantity,
          ...auditOnUpdate(actorId),
        },
      });

      await this.recordMovement(tx, {
        productId,
        movementType: 'receipt',
        quantityDelta: dto.quantity,
        referenceType: INVENTORY_REFERENCE_MANUAL,
        note: dto.note?.trim() ?? '',
        actorId,
      });

      return toProductInventoryResponseDto(updated);
    });
  }

  private async lockInventory(db: InventoryDb, productId: string) {
    await this.assertProductExists(productId, db);
    const rows = await db.$queryRaw<
      Array<{
        product_id: string;
        quantity_on_hand: number;
        quantity_reserved: number;
        quantity_available: number;
        low_stock_threshold: number | null;
      }>
    >(
      Prisma.sql`
        SELECT product_id, quantity_on_hand, quantity_reserved, quantity_available, low_stock_threshold
        FROM product_inventory
        WHERE product_id = ${productId}::uuid
        FOR UPDATE
      `,
    );
    if (rows.length === 0) {
      throw new NotFoundException('inventory not found for product');
    }
    const row = rows[0];
    return {
      productId: row.product_id,
      quantityOnHand: row.quantity_on_hand,
      quantityReserved: row.quantity_reserved,
      quantityAvailable: row.quantity_available,
      lowStockThreshold: row.low_stock_threshold,
    };
  }

  private async recordMovement(
    db: InventoryDb,
    input: {
      productId: string;
      movementType: InventoryMovementType;
      quantityDelta: number;
      referenceType: string;
      referenceId?: string;
      note: string;
      actorId: string;
    },
  ): Promise<void> {
    if (input.quantityDelta === 0) {
      throw new BadRequestException('movement quantityDelta must not be 0');
    }
    await db.inventoryMovement.create({
      data: {
        productId: input.productId,
        movementType: input.movementType,
        quantityDelta: input.quantityDelta,
        referenceType: input.referenceType,
        referenceId: input.referenceId ?? null,
        note: input.note,
        createdById: input.actorId,
      },
    });
  }

  private async assertProductExists(
    productId: string,
    db: InventoryDb = this.prisma,
  ): Promise<void> {
    const product = await db.product.findFirst({
      where: { id: productId, ...notDeletedWhere },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('product not found');
    }
  }
}
