import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  const prisma = {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  };

  const sampleUser = {
    id: 'user-1',
    email: 'a@b.co',
    username: 'alice',
    fullName: 'Alice',
    passwordHash: 'hidden',
    roleId: 'role-1',
    avatarUrl: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: null,
    active: true,
    deleted: false,
    deletedAt: null,
    createdById: 'user-1',
    updatedById: null,
    deletedById: null,
    role: {
      id: 'role-1',
      code: 'customer',
      name: 'Cliente',
      description: '',
      active: true,
      deleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(UsersService);
  });

  it('findMe returns public user fields', async () => {
    prisma.user.findFirst.mockResolvedValue(sampleUser);
    const result = await service.findMe('user-1');
    expect(result.role).toBe('customer');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('findMe throws when missing', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(service.findMe('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('findAll paginates', async () => {
    prisma.user.findMany.mockResolvedValue([sampleUser]);
    prisma.user.count.mockResolvedValue(1);
    const result = await service.findAll(1, 20);
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it('disable rejects self-target', async () => {
    await expect(service.disable('user-1', 'user-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('softDelete rejects self-target', async () => {
    await expect(service.softDelete('user-1', 'user-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('enable updates active with audit', async () => {
    prisma.user.findFirst
      .mockResolvedValueOnce({ ...sampleUser, active: false })
      .mockResolvedValueOnce({ ...sampleUser, active: true });
    prisma.user.update.mockResolvedValue({ ...sampleUser, active: true });

    const result = await service.enable('user-1', 'admin-1');

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: true }),
      }),
    );
    expect(result.active).toBe(true);
  });
});
