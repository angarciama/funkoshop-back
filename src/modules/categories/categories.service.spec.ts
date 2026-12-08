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

  const actorId = 'admin-user-id';

  const row = {
    id: 'cat-1',
    name: 'peliculas',
    slug: 'peliculas',
    description: 'Películas',
    active: true,
    deleted: false,
    deletedAt: null,
    createdById: actorId,
    updatedById: null,
    deletedById: null,
    createdAt: new Date(),
    updatedAt: null,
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
        where: { deleted: false, active: true },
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
    await expect(service.create({ name: 'X', slug: 'peliculas' }, actorId)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('enable sets active true with audit', async () => {
    prisma.category.findFirst.mockResolvedValue({ ...row, active: false });
    prisma.category.update.mockResolvedValue({ ...row, active: true });

    await service.enable('cat-1', actorId);

    expect(prisma.category.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: true, updatedBy: { connect: { id: actorId } } }),
      }),
    );
  });

  it('disable sets active false with audit', async () => {
    prisma.category.findFirst.mockResolvedValue(row);
    prisma.category.update.mockResolvedValue({ ...row, active: false });

    await service.disable('cat-1', actorId);

    expect(prisma.category.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: false }),
      }),
    );
  });

  it('softDelete marks deleted instead of hard delete', async () => {
    prisma.category.findFirst.mockResolvedValue(row);
    prisma.category.update.mockResolvedValue({ ...row, active: false, deleted: true });

    await service.softDelete('cat-1', actorId);

    expect(prisma.category.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'cat-1' },
        data: expect.objectContaining({
          active: false,
          deleted: true,
          deletedBy: { connect: { id: actorId } },
        }),
      }),
    );
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });

  it('softDelete throws when already deleted', async () => {
    prisma.category.findFirst.mockResolvedValue(null);
    await expect(service.softDelete('missing', actorId)).rejects.toBeInstanceOf(NotFoundException);
  });
});
