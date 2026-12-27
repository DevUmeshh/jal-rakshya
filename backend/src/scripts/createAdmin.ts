import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole } from '@prisma/client';

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'System Admin').trim();
  const requestedRole = (process.env.USER_ROLE || 'admin') as UserRole;

  if (!email || !password || password.length < 10) {
    console.error(
      'Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="strong-password-10+" npx tsx src/scripts/createAdmin.ts'
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, role: requestedRole },
      create: { email, name, passwordHash, role: requestedRole },
      select: { id: true, email: true, name: true, role: true },
    });
    console.log('Created/updated user:', user);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('createAdmin failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
