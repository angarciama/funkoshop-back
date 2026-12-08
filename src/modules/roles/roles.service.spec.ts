import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RolesService } from './roles.service.js';

describe('RolesService', () => {
  let service: RolesService;

  const prisma = {
    permission: { findMany: vi.fn() },
    role: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    user: { count: vi.fn() },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(RolesService);
  });

  it('rejects reserved system role code on create', async () => {
    await expect(
      service.create({ code: 'admin', name: 'x', description: '' }, 'actor'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('forbids disable on system role', async () => {
    prisma.role.findFirst.mockResolvedValue({ code: 'customer' });
    await expect(service.disable('role-id', 'actor')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects unknown service endpoints', async () => {
    prisma.role.findFirst.mockResolvedValue({ id: 'role-id', code: 'custom', deleted: false });
    prisma.permission.findMany.mockResolvedValue([]);
    await expect(
      service.setPermissions('role-id', [{ method: 'POST', path: '/missing/route' }], 'actor'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
