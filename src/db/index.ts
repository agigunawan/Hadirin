import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore when .env is absent in serverless/production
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

const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'hadir_in',
  timezone: 'Z',
  ssl: resolveSslOptions(host),
  waitForConnections: true,
  connectionLimit: 5,
});

// Align MySQL/TiDB session time_zone with Drizzle ORM UTC timestamp parsing.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export const db = drizzle(pool, { schema, mode: 'default' });
export { pool };
