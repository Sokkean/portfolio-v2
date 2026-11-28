/**
 * Server-only admin commands (never exposed over HTTP).
 *   pnpm cli reset-password <new-password>   → sets a new admin password, unlocks the account, signs out all sessions
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { createPgAdapter } from './prisma/pg-adapter.js';
import { PrismaClient } from './generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: createPgAdapter(process.env.DATABASE_URL!) });

async function main() {
  const [command, arg] = process.argv.slice(2);
  switch (command) {
    case 'reset-password': {
      if (!arg || arg.length < 8) throw new Error('Usage: pnpm cli reset-password <new-password> (at least 8 characters)');
      const passwordHash = await new PasswordHasher().hash(arg);
      await prisma.$transaction([
        prisma.user.updateMany({ data: { passwordHash, failedAttempts: 0, lockedUntil: null } }),
        prisma.refreshToken.updateMany({ where: { revokedAt: null }, data: { revokedAt: new Date() } }),
      ]);
      console.log('Password reset. The account is unlocked and all sessions were signed out.');
      break;
    }
    default:
      console.log('Usage: pnpm cli <command>\n\nCommands:\n  reset-password <new>   Set a new admin password (forgotten password / locked out)');
      process.exitCode = command ? 1 : 0;
  }
}

main()
  .catch((error: unknown) => {
    console.error(String(error));
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
