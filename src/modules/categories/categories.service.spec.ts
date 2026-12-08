import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  let service: CategoriesService;

  const prisma = {
    category: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  const row = {
    id: 'cat-1',
    name: 'peliculas',
    slug: 'peliculas',
    active: true,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [CategoriesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(CategoriesService);
  });

  it('findAll returns only catalog categories', async () => {
    prisma.category.findMany.mockResolvedValue([row]);
    const result = await service.findAll();
    expect(prisma.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deletedAt: null, active: true },
      }),
    );
    expect(result).toHaveLength(1);
  });

  it('create throws on duplicate slug', async () => {
    prisma.category.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(service.create({ name: 'X', slug: 'peliculas' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('remove soft-deletes instead of hard delete', async () => {
    prisma.category.findFirst.mockResolvedValue(row);
    prisma.category.update.mockResolvedValue({ ...row, active: false, deletedAt: new Date() });

    await service.remove('cat-1');

    expect(prisma.category.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'cat-1' },
        data: expect.objectContaining({ active: false, deletedAt: expect.any(Date) }),
      }),
    );
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });

  it('remove throws when already soft-deleted', async () => {
    prisma.category.findFirst.mockResolvedValue(null);
    await expect(service.remove('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
