import { NotFoundException } from '@nestjs/common';
import { auditOnSoftDelete, auditOnUpdate } from './audit.constants.js';
import { notDeletedWhere, rejectReEnableWhenDeleted } from './catalog.constants.js';

type PrismaDelegate<T> = {
  findFirst(args: { where: { id: string } & typeof notDeletedWhere }): Promise<T | null>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<T>;
};

type RowWithFlags = { active: boolean; deleted: boolean };

export async function enableCatalogRow<T extends RowWithFlags>(
  delegate: PrismaDelegate<T>,
  id: string,
  actorId: string,
  notFoundMessage: string,
): Promise<T> {
  const existing = await delegate.findFirst({ where: { id, ...notDeletedWhere } });
  if (!existing) {
    throw new NotFoundException(notFoundMessage);
  }
  rejectReEnableWhenDeleted(existing.deleted, true);
  if (existing.active) {
    return existing;
  }
  return delegate.update({
    where: { id },
    data: { active: true, ...auditOnUpdate(actorId) },
  });
}

export async function disableCatalogRow<T extends RowWithFlags>(
  delegate: PrismaDelegate<T>,
  id: string,
  actorId: string,
  notFoundMessage: string,
): Promise<T> {
  const existing = await delegate.findFirst({ where: { id, ...notDeletedWhere } });
  if (!existing) {
    throw new NotFoundException(notFoundMessage);
  }
  if (!existing.active) {
    return existing;
  }
  return delegate.update({
    where: { id },
    data: { active: false, ...auditOnUpdate(actorId) },
  });
}

export async function softDeleteCatalogRow<T extends RowWithFlags>(
  delegate: PrismaDelegate<T>,
  id: string,
  actorId: string,
  notFoundMessage: string,
): Promise<void> {
  const existing = await delegate.findFirst({ where: { id, ...notDeletedWhere } });
  if (!existing) {
    throw new NotFoundException(notFoundMessage);
  }
  await delegate.update({
    where: { id },
    data: auditOnSoftDelete(actorId),
  });
}
