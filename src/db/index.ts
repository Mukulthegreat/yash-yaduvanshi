import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
import * as schema from "./schema";
import fs from "node:fs";
import path from "node:path";

export type AppDb = ReturnType<typeof drizzlePg<typeof schema>>;

type GlobalDbCache = {
  __yashDb?: AppDb;
  __yashPglite?: PGlite;
  __yashPgPool?: Pool;
  __yashInitPromise?: Promise<void>;
  __yashBootstrapPromise?: Promise<void>;
  __yashBootstrapped?: boolean;
};

const globalCache = globalThis as unknown as GlobalDbCache;

function getConfiguredPostgresUrl(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_POOLED,
  ];
  return candidates.find(
    (u): u is string =>
      Boolean(u && (u.startsWith("postgres://") || u.startsWith("postgresql://")))
  );
}

export function getDatabaseMode(): "postgres" | "pglite" {
  return getConfiguredPostgresUrl() ? "postgres" : "pglite";
}

export function getDbSync(): AppDb {
  if (globalCache.__yashDb) {
    return globalCache.__yashDb;
  }

  const databaseUrl = getConfiguredPostgresUrl();
  if (databaseUrl) {
    const needsSsl =
      databaseUrl.includes("sslmode=require") ||
      databaseUrl.includes("neon.tech") ||
      databaseUrl.includes("supabase.co") ||
      process.env.VERCEL === "1";

    const pool = new Pool({
      connectionString: databaseUrl,
      max: process.env.VERCEL === "1" ? 5 : 10,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
    globalCache.__yashPgPool = pool;
    const db = drizzlePg(pool, { schema });
    globalCache.__yashDb = db;
    return db;
  }

  const dataDir =
    process.env.VERCEL === "1"
      ? "/tmp/yash-pgdata"
      : path.resolve(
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

async function runAutoBootstrap(db: AppDb): Promise<void> {
  if (globalCache.__yashBootstrapped) return;

  // Check if schema already exists
  try {
    const check = await db.execute(
      sql`SELECT to_regclass('public.products') AS tbl`
    );
    const tbl = (check.rows?.[0] as { tbl?: string | null } | undefined)?.tbl;
    if (tbl) {
      globalCache.__yashBootstrapped = true;
      return;
    }
  } catch {
    // proceed to migrate + seed
  }

  const migrationsFolder = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "drizzle"
  );

  if (getDatabaseMode() === "postgres") {
    const pool = globalCache.__yashPgPool;
    if (pool) {
      const client = await pool.connect();
      try {
        await client.query("SELECT pg_advisory_lock(882026)");
        await migratePg(db, { migrationsFolder });
        const { runSeed } = await import("./seed");
        await runSeed(db);
      } finally {
        await client
          .query("SELECT pg_advisory_unlock(882026)")
          .catch(() => {});
        client.release();
      }
    }
  } else {
    const pgliteDb = db as unknown as Parameters<typeof migratePglite>[0];
    await migratePglite(pgliteDb, { migrationsFolder });
    const { runSeed } = await import("./seed");
    await runSeed(db);
  }

  globalCache.__yashBootstrapped = true;
}

export async function ensureDbReady(options?: {
  skipBootstrap?: boolean;
}): Promise<AppDb> {
  const db = getDbSync();
  if (globalCache.__yashPglite && !globalCache.__yashInitPromise) {
    globalCache.__yashInitPromise = globalCache.__yashPglite.waitReady;
  }
  if (globalCache.__yashInitPromise) {
    await globalCache.__yashInitPromise;
  }

  if (!options?.skipBootstrap && !globalCache.__yashBootstrapped) {
    if (!globalCache.__yashBootstrapPromise) {
      globalCache.__yashBootstrapPromise = runAutoBootstrap(db).finally(() => {
        globalCache.__yashBootstrapPromise = undefined;
      });
    }
    await globalCache.__yashBootstrapPromise;
  }

  return db;
}

export function getRawPglite(): PGlite | undefined {
  return globalCache.__yashPglite;
}

export function getRawPgPool(): Pool | undefined {
  return globalCache.__yashPgPool;
}
