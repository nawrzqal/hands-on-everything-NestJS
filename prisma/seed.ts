import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const seededEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ?? 'admin@example.com';
  const seededPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin!234';
  const passwordHash = await argon2.hash(seededPassword);

  const seededUser = await prisma.user.upsert({
    where: { email: seededEmail },
    update: {
      username: 'stellora-admin',
      firstName: 'Stellora',
      lastName: 'Admin',
      password: passwordHash,
      shortBio: 'Seeded administrator account for local development.',
      role: Role.ADMIN,
    },
    create: {
      email: seededEmail,
      username: 'stellora-admin',
      firstName: 'Stellora',
      lastName: 'Admin',
      password: passwordHash,
      shortBio: 'Seeded administrator account for local development.',
      role: Role.ADMIN,
    },
  });

  console.log(`Seeded user: ${seededUser.email} (${seededUser.id})`);
}

main()
  .catch(async (error: unknown) => {
    console.error('Prisma seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
