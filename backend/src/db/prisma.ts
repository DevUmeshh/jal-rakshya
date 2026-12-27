import { PrismaClient } from '@prisma/client';

declare global {
  // Reuse PrismaClient across serverless warm invocations.
  var __jalRakshyaPrisma: PrismaClient | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPrisma(): PrismaClient | null {
  if (!isDatabaseConfigured()) return null;
  if (!global.__jalRakshyaPrisma) {
    global.__jalRakshyaPrisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
  }
  return global.__jalRakshyaPrisma;
}
