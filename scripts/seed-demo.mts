/**
 * Mengisi akun demo dengan data dummy 6 bulan terakhir.
 * Jalankan: npm run db:seed
 *
 * Akun "demo" dihapus lalu dibuat ulang setiap kali dijalankan, jadi script ini
 * juga berfungsi untuk me-reset demo. Akun lain tidak disentuh.
 */
import "dotenv/config"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "../src/db/schema"
import { DEMO_PASSWORD, DEMO_USERNAME, seedDemo } from "../src/db/seed-demo"

const url = process.env.DATABASE_URL
if (!url) {
  console.error("DATABASE_URL belum diatur di .env")
  process.exit(1)
}

const client = postgres(url, { max: 1, prepare: false })

try {
  const total = await seedDemo(drizzle(client, { schema }))
  console.log(`Akun demo siap di ${new URL(url).hostname} (${total} transaksi).`)
  console.log(`Username: ${DEMO_USERNAME}\nPassword: ${DEMO_PASSWORD}`)
} catch (error) {
  console.error("Gagal mengisi data demo:", error)
  process.exitCode = 1
} finally {
  await client.end()
}
