import "server-only"

import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema"

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur. Salin .env.example ke .env.")
}

// Simpan koneksi di globalThis agar HMR saat development tidak membuat pool baru terus-menerus.
const globalForDb = globalThis as unknown as {
  pgClient?: ReturnType<typeof postgres>
}

const client = globalForDb.pgClient ?? postgres(connectionString, { max: 10 })
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client

export const db = drizzle(client, { schema })
