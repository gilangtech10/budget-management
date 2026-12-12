import "server-only"

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import { DEMO_MODE } from "@/lib/demo"

import * as schema from "./schema"

type Database = PostgresJsDatabase<typeof schema>

// Simpan di globalThis agar HMR saat development tidak membuat pool baru
// terus-menerus, dan agar semua route berbagi satu database demo.
const globalForDb = globalThis as unknown as {
  pgClient?: ReturnType<typeof postgres>
  demoDb?: Promise<Database>
}

function connect(): Database {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diatur. Salin .env.example ke .env.")
  }
  const client = globalForDb.pgClient ?? postgres(connectionString, { max: 10 })
  if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client
  return drizzle(client, { schema })
}

function connectDemo(): Promise<Database> {
  // Query builder-nya sama; hanya tipe hasil mentah driver yang berbeda.
  globalForDb.demoDb ??= import("./demo").then(
    async (m) => (await m.createDemoDb()) as unknown as Database
  )
  return globalForDb.demoDb
}

export const db = DEMO_MODE ? await connectDemo() : connect()
