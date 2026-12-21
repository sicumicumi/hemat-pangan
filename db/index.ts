import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const url = process.env.DATABASE_URL || 'file:./local.db';
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

/**
 * Klien libSQL tunggal.
 * Mode lokal memakai DATABASE_URL="file:./local.db".
 * Mode production (Vercel + Turso) cukup mengganti env var DATABASE_URL & TURSO_AUTH_TOKEN.
 */
export const client = createClient({
  url,
  authToken,
});

export const db = drizzle(client, { schema });
