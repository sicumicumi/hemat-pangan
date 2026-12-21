import type { Config } from 'drizzle-kit';

const dbUrl = process.env.DATABASE_URL || 'file:./local.db';
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

export default {
  schema: './db/schema.ts',
  out: './drizzle',
  dialect: 'turso',
  dbCredentials: {
    url: dbUrl,
    authToken,
  },
} satisfies Config;
