import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

  const prisma = {
    product: {
      findMany: vi.fn(),
      count: vi.fn(),
      findFirst: vi.fn(),
      findFirstOrThrow: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    category: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const inventory = {
    createForProduct: vi.fn(),
  };

  const actorId = 'admin-user-id';

  const category = {
    id: 'cat-1',
    name: 'series infantiles',
    slug: 'series-infantiles',
    active: true,
    deleted: false,
    deletedAt: null,
    createdById: actorId,
    updatedById: null,
    deletedById: null,
    description: '',
    createdAt: new Date(),
    updatedAt: null,
  };

  const product = {
    id: 'prod-1',
    name: 'Avatar',
    description: 'Funko',
    priceAmount: 35000,
    imageUrl: 'https://example.com/a.png',
    active: true,
    deleted: false,
    deletedAt: null,
    createdById: actorId,
    updatedById: null,
    deletedById: null,
    categoryId: 'cat-1',
    category,
    inventory: {
      productId: 'prod-1',
      quantityOnHand: 10,
      quantityReserved: 0,
      quantityAvailable: 10,
      lowStockThreshold: null,
      createdAt: new Date(),
      createdById: actorId,
      updatedAt: null,
      updatedById: null,
    },
    createdAt: new Date(),
    updatedAt: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prisma },
        { provide: InventoryService, useValue: inventory },
      ],
    }).compile();
    service = module.get(ProductsService);
  });

  it('findAll rejects categoryId and categorySlug together', async () => {
    await expect(
      service.findAll({ page: 1, limit: 20, categoryId: 'cat-1', categorySlug: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('create requires available category', async () => {
    prisma.category.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        {
          name: 'X',
          description: 'Y',
          priceAmount: 1000,
          imageUrl: 'https://example.com/x.png',
          categoryId: 'missing',
        },
        actorId,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('softDelete marks product deleted', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'prod-1', active: true, deleted: false });
    prisma.product.update.mockResolvedValue(product);

    await service.softDelete('prod-1', actorId);

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          active: false,
          deleted: true,
          deletedBy: { connect: { id: actorId } },
        }),
      }),
    );
  });

  it('findOne throws when not in catalog', async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
