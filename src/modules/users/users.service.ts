import { Injectable, NotFoundException } from '@nestjs/common';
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
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: userInclude,
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return toUserResponseDto(user);
  }

  async updateMe(userId: string, dto: UpdateUserMeDto): Promise<UserResponseDto> {
    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
          ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
        },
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
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: userInclude,
      }),
      this.prisma.user.count(),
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
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: userInclude,
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    return toUserResponseDto(user);
  }
}
