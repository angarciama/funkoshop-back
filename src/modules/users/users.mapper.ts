import type { Role, User } from '@prisma/client';
import type { UserResponseDto } from './dto/user-response.dto.js';

export type UserWithRole = User & { role: Role };

export function toUserResponseDto(user: UserWithRole): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    fullName: user.fullName,
    role: user.role.code,
    avatarUrl: user.avatarUrl,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
