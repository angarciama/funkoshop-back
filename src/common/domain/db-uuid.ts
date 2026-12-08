import type { PrismaClient } from '@prisma/client';

/** UUID v7 generado en PostgreSQL (misma política que el esquema). */
export async function newDbUuid(prisma: PrismaClient): Promise<string> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`SELECT uuidv7() AS id`;
  return rows[0].id;
}
