import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore when .env is absent in CI/production
}

const host = process.env.DB_HOST ?? '127.0.0.1';
const port = Number(process.env.DB_PORT ?? 3306);
const user = process.env.DB_USERNAME ?? 'root';
const password = process.env.DB_PASSWORD ?? '';
const database = process.env.DB_DATABASE ?? 'hadir_in';
const auth = password
  ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}`
  : encodeURIComponent(user);

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url: `mysql://${auth}@${host}:${port}/${database}`,
  },
});
