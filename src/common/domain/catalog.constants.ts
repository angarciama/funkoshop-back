import { BadRequestException } from '@nestjs/common';

/** Catálogo público: habilitado y no eliminado. */
export const catalogRowWhere = {
  deleted: false,
  active: true,
} as const;

/** Fila en BD que aún no fue eliminada (puede estar deshabilitada). */
export const notDeletedWhere = {
  deleted: false,
} as const;

export function rejectReEnableWhenDeleted(deleted: boolean, nextActive?: boolean): void {
  if (nextActive === true && deleted) {
    throw new BadRequestException('deleted records cannot be re-enabled');
  }
}
