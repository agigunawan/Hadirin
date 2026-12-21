import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, pool } from './index';
import { auditLogs, users } from './schema';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore missing .env
}

function getArg(flag: string, fallback: string): string {
  const prefix = `--${flag}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

async function main() {
  const username = getArg('username', 'superadmin').trim();
  const passwordArg = getArg('password', '');
  const name = getArg('name', 'Super Admin BBKK').trim();

  const password =
    passwordArg || crypto.randomBytes(9).toString('base64url');
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await db.query.users.findFirst({
    where: eq(users.username, username),
  });

  if (existing) {
    await db
      .update(users)
      .set({
        name,
        password: passwordHash,
        role: 'SUPER_ADMIN',
      })
      .where(eq(users.id, existing.id));
  } else {
    await db.insert(users).values({
      id: crypto.randomUUID(),
      username,
      name,
      password: passwordHash,
      role: 'SUPER_ADMIN',
    });
  }

  await db.insert(auditLogs).values({
    username,
    action: 'RESCUE_ADMIN_RESET',
    detail: `Super Admin credentials reset via CLI for ${username}`,
    ipAddress: '127.0.0.1',
  });

  console.log(`Super Admin '${username}' berhasil di-reset.`);
  if (!passwordArg) {
    console.log(`Password baru: ${password}`);
  }
}

main()
  .catch((err) => {
    console.error('Gagal reset admin:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
