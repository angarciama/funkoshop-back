import type { Prisma } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';

export type InventoryDb = Prisma.TransactionClient | PrismaService;
