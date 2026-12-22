import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore when .env is absent in CI/production
}

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '']);

function resolveSslOptions(host: string) {
  if (LOCAL_HOSTS.has(host)) {
    return undefined;
  }

  const configuredCa = process.env.DB_SSL_CA;
  const candidatePaths = [
    configuredCa ? path.resolve(process.cwd(), configuredCa) : null,
    path.resolve(process.cwd(), 'cert/cacert.pem'),
    '/etc/pki/tls/certs/ca-bundle.crt',
  ].filter((p): p is string => Boolean(p));

  for (const caPath of candidatePaths) {
    if (fs.existsSync(caPath)) {
      return {
        ca: fs.readFileSync(caPath, 'utf8'),
        minVersion: 'TLSv1.2' as const,
      };
    }
  }

  return { minVersion: 'TLSv1.2' as const };
}

const host = process.env.DB_HOST ?? '127.0.0.1';
const port = Number(process.env.DB_PORT ?? 3306);
const user = process.env.DB_USERNAME ?? 'root';
const password = process.env.DB_PASSWORD ?? '';
const database = process.env.DB_DATABASE ?? 'hadir_in';
const ssl = resolveSslOptions(host);

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    host,
    port,
    user,
    password,
    database,
    ...(ssl ? { ssl } : {}),
  },
});
