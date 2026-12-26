import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import * as schema from "./schema";
import fs from "node:fs";
import path from "node:path";

export type AppDb = ReturnType<typeof drizzlePg<typeof schema>>;

type GlobalDbCache = {
  __yashDb?: AppDb;
  __yashPglite?: PGlite;
  __yashPgPool?: Pool;
  __yashInitPromise?: Promise<void>;
};

const globalCache = globalThis as unknown as GlobalDbCache;

function isPostgresUrl(url: string | undefined): url is string {
  return Boolean(
    url &&
      (url.startsWith("postgres://") || url.startsWith("postgresql://"))
  );
}

export function getDatabaseMode(): "postgres" | "pglite" {
  return isPostgresUrl(process.env.DATABASE_URL) ? "postgres" : "pglite";
}

export function getDbSync(): AppDb {
  if (globalCache.__yashDb) {
    return globalCache.__yashDb;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (isPostgresUrl(databaseUrl)) {
    const pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
    });
    globalCache.__yashPgPool = pool;
    const db = drizzlePg(pool, { schema });
    globalCache.__yashDb = db;
    return db;
  }

  const dataDir = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.PGLITE_DATA_DIR || "./data/pgdata"
  );
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });

  const client = new PGlite(dataDir);
  globalCache.__yashPglite = client;
  const db = drizzlePglite(client, { schema }) as unknown as AppDb;
  globalCache.__yashDb = db;
  return db;
}

export async function ensureDbReady(): Promise<AppDb> {
  const db = getDbSync();
  if (globalCache.__yashPglite && !globalCache.__yashInitPromise) {
    globalCache.__yashInitPromise = globalCache.__yashPglite.waitReady;
  }
  if (globalCache.__yashInitPromise) {
    await globalCache.__yashInitPromise;
  }
  return db;
}

export function getRawPglite(): PGlite | undefined {
  return globalCache.__yashPglite;
}

export function getRawPgPool(): Pool | undefined {
  return globalCache.__yashPgPool;
}
