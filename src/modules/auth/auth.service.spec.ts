import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';

const usableRole = { code: 'customer', active: true, deleted: false };

describe('AuthService', () => {
  let service: AuthService;

  const prisma = {
    role: { findFirst: vi.fn() },
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'user-1' }]),
  };

  const passwords = {
    hash: vi.fn(),
    verify: vi.fn(),
    dummyHash: vi.fn().mockReturnValue('dummy'),
  };

  const jwt = { sign: vi.fn().mockReturnValue('token') };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordService, useValue: passwords },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('register', () => {
    it('assigns customer role and returns token', async () => {
      prisma.role.findFirst.mockResolvedValue({ id: 'role-1', code: 'customer' });
      prisma.user.findFirst.mockResolvedValue(null);
      passwords.hash.mockResolvedValue('argon-hash');
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'a@b.co',
        username: 'alice',
        fullName: 'Alice',
        avatarUrl: null,
        active: true,
        deleted: false,
        role: usableRole,
      });

      const result = await service.register({
        email: 'a@b.co',
        username: 'alice',
        fullName: 'Alice',
        password: 'Secret1a',
        passwordConfirm: 'Secret1a',
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            id: 'user-1',
            email: 'a@b.co',
            createdBy: { connect: { id: 'user-1' } },
          }),
        }),
      );
      expect(result.accessToken).toBe('token');
      expect(result.user.role).toBe('customer');
    });

    it('throws when email exists', async () => {
      prisma.role.findFirst.mockResolvedValue({ id: 'role-1', code: 'customer' });
      prisma.user.findFirst.mockResolvedValue({ email: 'a@b.co', username: 'other' });

      await expect(
        service.register({
          email: 'a@b.co',
          username: 'alice',
          fullName: 'Alice',
          password: 'Secret1a',
          passwordConfirm: 'Secret1a',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('rejects invalid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      passwords.verify.mockResolvedValue(false);

      await expect(service.login({ email: 'a@b.co', password: 'wrong' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(passwords.verify).toHaveBeenCalledWith('wrong', 'dummy');
    });

    it('accepts valid bcrypt admin hash', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'admin-1',
        email: 'admin@funkoshop.local',
        username: 'admin',
        fullName: 'Admin',
        avatarUrl: null,
        passwordHash: '$2b$hash',
        active: true,
        deleted: false,
        role: { code: 'admin', active: true, deleted: false },
      });
      passwords.verify.mockResolvedValue(true);

      const result = await service.login({
        email: 'admin@funkoshop.local',
        password: 'ChangeMe123!',
      });

      expect(result.user.role).toBe('admin');
      expect(jwt.sign).toHaveBeenCalledWith({ sub: 'admin-1', role: 'admin' });
    });
  });
});
