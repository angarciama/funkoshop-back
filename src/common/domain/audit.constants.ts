/** Relaciones Prisma para setear el actor en mutaciones (UUID de users.id). */
export function auditOnCreate(actorId: string) {
  return {
    createdBy: { connect: { id: actorId } },
    updatedBy: { connect: { id: actorId } },
  } as const;
}

export function auditOnUpdate(actorId: string) {
  return {
    updatedBy: { connect: { id: actorId } },
  } as const;
}

export function auditOnSoftDelete(actorId: string) {
  return {
    deleted: true,
    active: false,
    deletedAt: new Date(),
    deletedBy: { connect: { id: actorId } },
    updatedBy: { connect: { id: actorId } },
  } as const;
}
