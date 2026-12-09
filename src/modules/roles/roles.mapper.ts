import type { Permission, Role } from '@prisma/client';
import { endpointKey, type HttpMethod } from '../../common/domain/api-endpoint.utils.js';
import type { PermissionResponseDto } from './dto/permission-response.dto.js';
import type { RoleResponseDto } from './dto/role-response.dto.js';

type RoleWithPermissions = Role & { permissions: Pick<Permission, 'method' | 'path'>[] };

export function toPermissionResponseDto(permission: Permission): PermissionResponseDto {
  return {
    id: permission.id,
    method: permission.method,
    path: permission.path,
    description: permission.description,
  };
}

export function toRoleResponseDto(role: RoleWithPermissions): RoleResponseDto {
  const endpoints = role.permissions
    .map((p) => ({ method: p.method, path: p.path }))
    .sort((a, b) =>
      endpointKey({ method: a.method as HttpMethod, path: a.path }).localeCompare(
        endpointKey({ method: b.method as HttpMethod, path: b.path }),
      ),
    );

  return {
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    active: role.active,
    deleted: role.deleted,
    endpoints,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
    deletedAt: role.deletedAt,
  };
}
