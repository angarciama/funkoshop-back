import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from './inventory.service.js';

describe('InventoryService', () => {
  let service: InventoryService;

  const actorId = 'admin-id';
  const productId = 'product-id';

  const prisma = {
    product: {
      findFirst: vi.fn(),
    },
    productInventory: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    inventoryMovement: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [InventoryService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(InventoryService);
  });

  it('createForProduct rejects negative initial stock', async () => {
    await expect(
      service.createForProduct(prisma as never, productId, actorId, -1),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('findByProductId throws when inventory row missing', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: productId });
    prisma.productInventory.findUnique.mockResolvedValue(null);
    await expect(service.findByProductId(productId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('adjust rejects zero delta', async () => {
    await expect(service.adjust(productId, { quantityDelta: 0 }, actorId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('adjust applies delta inside transaction', async () => {
    prisma.$transaction.mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) =>
      fn(prisma),
    );
    prisma.$queryRaw.mockResolvedValue([
      {
        product_id: productId,
        quantity_on_hand: 10,
        quantity_reserved: 2,
        quantity_available: 8,
        low_stock_threshold: null,
      },
    ]);
    prisma.product.findFirst.mockResolvedValue({ id: productId });
    prisma.productInventory.update.mockResolvedValue({
      productId,
      quantityOnHand: 12,
      quantityReserved: 2,
      quantityAvailable: 10,
      lowStockThreshold: null,
    });

    const result = await service.adjust(productId, { quantityDelta: 2 }, actorId);

    expect(result.quantityOnHand).toBe(12);
    expect(prisma.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          movementType: 'adjustment',
          quantityDelta: 2,
        }),
      }),
    );
  });
});
