import path from "node:path";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { ensureDbReady, getDatabaseMode, getRawPgPool, getRawPglite } from "./index";

export async function runMigrations() {
  const db = await ensureDbReady({ skipBootstrap: true });
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");

  if (getDatabaseMode() === "postgres") {
    await migratePg(db, { migrationsFolder });
  } else {
    const pgliteDb = db as unknown as Parameters<typeof migratePglite>[0];
    await migratePglite(pgliteDb, { migrationsFolder });
  }
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log(`Migrations applied cleanly (${getDatabaseMode()} mode).`);
      await getRawPglite()?.close();
      await getRawPgPool()?.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Migration failed:", err);
      await getRawPglite()?.close();
      await getRawPgPool()?.end();
      process.exit(1);
    });
}
