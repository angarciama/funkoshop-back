import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  endpointKey,
  type HttpMethod,
  normalizeServicePath,
} from '../../common/domain/api-endpoint.utils.js';
import { SYSTEM_ROLE_CODES } from '../../common/domain/api-endpoints.catalog.js';
import { auditOnCreate, auditOnUpdate } from '../../common/domain/audit.constants.js';
import { catalogRowWhere, notDeletedWhere } from '../../common/domain/catalog.constants.js';
import {
  disableCatalogRow,
  enableCatalogRow,
  softDeleteCatalogRow,
} from '../../common/domain/catalog-lifecycle.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateRoleDto } from './dto/create-role.dto.js';
import type { PermissionResponseDto } from './dto/permission-response.dto.js';
import type { RoleResponseDto } from './dto/role-response.dto.js';
import type { UpdateRoleDto } from './dto/update-role.dto.js';
import { toPermissionResponseDto, toRoleResponseDto } from './roles.mapper.js';

const roleWithPermissions = {
  include: { permissions: { select: { method: true, path: true } } },
} as const;

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPermissions(): Promise<PermissionResponseDto[]> {
    const rows = await this.prisma.permission.findMany({
      orderBy: [{ method: 'asc' }, { path: 'asc' }],
    });
    return rows.map(toPermissionResponseDto);
  }

  async findAll(): Promise<RoleResponseDto[]> {
    const roles = await this.prisma.role.findMany({
      where: catalogRowWhere,
      orderBy: { name: 'asc' },
      ...roleWithPermissions,
    });
    return roles.map(toRoleResponseDto);
  }

  async findOne(id: string): Promise<RoleResponseDto> {
    return toRoleResponseDto(await this.loadRole(id));
  }

  private async loadRole(id: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, ...notDeletedWhere },
      ...roleWithPermissions,
    });
    if (!role) {
      throw new NotFoundException('role not found');
    }
    return role;
  }

  async create(dto: CreateRoleDto, actorId: string): Promise<RoleResponseDto> {
    const code = dto.code.trim().toLowerCase();
    if ((SYSTEM_ROLE_CODES as readonly string[]).includes(code)) {
      throw new BadRequestException('reserved system role code');
    }
    try {
      const role = await this.prisma.role.create({
        data: {
          code,
          name: dto.name.trim(),
          description: dto.description?.trim() ?? '',
          ...auditOnCreate(actorId),
        },
        ...roleWithPermissions,
      });
      return toRoleResponseDto(role);
    } catch (error) {
      this.rethrowUniqueCode(error);
      throw error;
    }
  }

  async update(id: string, dto: UpdateRoleDto, actorId: string): Promise<RoleResponseDto> {
    const existing = await this.prisma.role.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!existing) {
      throw new NotFoundException('role not found');
    }

    const data: Prisma.RoleUpdateInput = { ...auditOnUpdate(actorId) };
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }

    const role = await this.prisma.role.update({
      where: { id },
      data,
      ...roleWithPermissions,
    });
    return toRoleResponseDto(role);
  }

  async setPermissions(
    id: string,
    endpoints: { method: string; path: string }[],
    actorId: string,
  ): Promise<RoleResponseDto> {
    const existing = await this.prisma.role.findFirst({
      where: { id, ...notDeletedWhere },
    });
    if (!existing) {
      throw new NotFoundException('role not found');
    }

    const normalized = endpoints.map((e) => ({
      method: e.method.trim().toUpperCase() as HttpMethod,
      path: normalizeServicePath(e.path),
    }));
    const uniqueKeys = [...new Set(normalized.map((e) => endpointKey(e)))];
    if (uniqueKeys.length !== normalized.length) {
      throw new BadRequestException('duplicate endpoint in list');
    }

    const permissions = await this.prisma.permission.findMany({
      where: {
        OR: normalized.map((e) => ({ method: e.method, path: e.path })),
      },
    });
    if (permissions.length !== normalized.length) {
      throw new BadRequestException('unknown service endpoint in list');
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: {
        ...auditOnUpdate(actorId),
        permissions: {
          set: permissions.map((p) => ({ id: p.id })),
        },
      },
      ...roleWithPermissions,
    });
    return toRoleResponseDto(role);
  }

  async enable(id: string, actorId: string): Promise<RoleResponseDto> {
    await enableCatalogRow(this.prisma.role, id, actorId, 'role not found');
    return toRoleResponseDto(await this.loadRole(id));
  }

  async disable(id: string, actorId: string): Promise<RoleResponseDto> {
    await this.assertNotSystemRole(id);
    await disableCatalogRow(this.prisma.role, id, actorId, 'role not found');
    return toRoleResponseDto(await this.loadRole(id));
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    await this.assertNotSystemRole(id);
    const usersCount = await this.prisma.user.count({
      where: { roleId: id, ...notDeletedWhere },
    });
    if (usersCount > 0) {
      throw new BadRequestException('role has active users');
    }
    await softDeleteCatalogRow(this.prisma.role, id, actorId, 'role not found');
  }

  private async assertNotSystemRole(id: string): Promise<void> {
    const role = await this.prisma.role.findFirst({
      where: { id, ...notDeletedWhere },
      select: { code: true },
    });
    if (!role) {
      throw new NotFoundException('role not found');
    }
    if ((SYSTEM_ROLE_CODES as readonly string[]).includes(role.code)) {
      throw new ForbiddenException('system role cannot be disabled or deleted');
    }
  }

  private rethrowUniqueCode(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('role code already exists');
    }
  }
}
