import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { CartService } from './cart.service.js';

describe('CartService', () => {
  let service: CartService;

  const userId = 'user-1';
  const cartId = 'cart-1';
  const productId = 'prod-1';

  const inventory = { changeReservation: vi.fn() };

  const prisma = {
    cart: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    cartItem: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
    product: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const emptyCart = {
    id: cartId,
    userId,
    updatedAt: null,
    createdAt: new Date(),
    items: [],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) =>
      fn(prisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: prisma },
        { provide: InventoryService, useValue: inventory },
      ],
    }).compile();
    service = module.get(CartService);
  });

  it('addItem rejects unavailable product', async () => {
    prisma.cart.findUnique.mockResolvedValue(emptyCart);
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.addItem(userId, { productId, quantity: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('updateItem throws when line missing', async () => {
    prisma.cart.findUnique.mockResolvedValue(emptyCart);

    await expect(service.updateItem(userId, productId, { quantity: 2 })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('addItem reserves stock and creates line', async () => {
    prisma.cart.findUnique.mockResolvedValue(emptyCart);
    prisma.product.findFirst.mockResolvedValue({ id: productId });
    prisma.cartItem.create.mockResolvedValue({});
    prisma.cart.update.mockResolvedValue({});
    prisma.cart.findUniqueOrThrow.mockResolvedValue({
      ...emptyCart,
      items: [
        {
          id: 'line-1',
          cartId,
          productId,
          quantity: 2,
          createdAt: new Date(),
          updatedAt: null,
          product: {
            id: productId,
            name: 'Funko',
            priceAmount: 1000,
            imageUrl: 'https://example.com/x.png',
            inventory: {
              quantityOnHand: 10,
              quantityReserved: 2,
              quantityAvailable: 8,
            },
          },
        },
      ],
    });

    const result = await service.addItem(userId, { productId, quantity: 2 });

    expect(inventory.changeReservation).toHaveBeenCalledWith(
      prisma,
      expect.objectContaining({ productId, delta: 2, cartId }),
    );
    expect(result.itemCount).toBe(2);
    expect(result.subtotalAmount).toBe(2000);
  });
});
