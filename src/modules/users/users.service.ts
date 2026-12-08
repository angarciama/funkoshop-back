import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { auditOnUpdate } from '../../common/domain/audit.constants.js';
import { catalogRowWhere, notDeletedWhere } from '../../common/domain/catalog.constants.js';
import {
  disableCatalogRow,
  enableCatalogRow,
  softDeleteCatalogRow,
} from '../../common/domain/catalog-lifecycle.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpdateUserMeDto } from './dto/update-user-me.dto.js';
import type { UserResponseDto } from './dto/user-response.dto.js';
import { toUserResponseDto } from './users.mapper.js';

export type PaginatedUsers = {
  data: UserResponseDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

const userInclude = { role: true } as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findMe(userId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...catalogRowWhere },
      include: userInclude,
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return toUserResponseDto(user);
  }

  async updateMe(userId: string, dto: UpdateUserMeDto): Promise<UserResponseDto> {
    const data: Prisma.UserUpdateInput = {};
    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName.trim();
    }
    if (dto.avatarUrl !== undefined) {
      data.avatarUrl = dto.avatarUrl;
    }
    if (Object.keys(data).length === 0) {
      return this.findMe(userId);
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: { ...data, ...auditOnUpdate(userId) },
        include: userInclude,
      });
      return toUserResponseDto(user);
    } catch {
      throw new NotFoundException('user not found');
    }
  }

  async findAll(page: number, limit: number): Promise<PaginatedUsers> {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: notDeletedWhere,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: userInclude,
      }),
      this.prisma.user.count({ where: notDeletedWhere }),
    ]);

    return {
      data: users.map(toUserResponseDto),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, ...notDeletedWhere },
      include: userInclude,
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return toUserResponseDto(user);
  }

  async enable(id: string, actorId: string): Promise<UserResponseDto> {
    const user = await enableCatalogRow(this.prisma.user, id, actorId, 'user not found');
    return this.toUserWithRole(user.id);
  }

  async disable(id: string, actorId: string): Promise<UserResponseDto> {
    this.assertNotSelf(actorId, id, 'cannot disable your own account');
    const user = await disableCatalogRow(this.prisma.user, id, actorId, 'user not found');
    return this.toUserWithRole(user.id);
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    this.assertNotSelf(actorId, id, 'cannot delete your own account');
    await softDeleteCatalogRow(this.prisma.user, id, actorId, 'user not found');
  }

  private assertNotSelf(actorId: string, targetId: string, message: string): void {
    if (actorId === targetId) {
      throw new BadRequestException(message);
    }
  }

  private async toUserWithRole(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, ...notDeletedWhere },
      include: userInclude,
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return toUserResponseDto(user);
  }
}
