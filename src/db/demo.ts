import "server-only"

import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

import * as schema from "./schema"
import { seedDemo } from "./seed-demo"

/** PostgreSQL di memori (PGlite), sudah dimigrasi dan berisi data dummy. */
export async function createDemoDb() {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: "drizzle" })
  await seedDemo(db)
  return db
}
