/**
 * Membuat database yang disebut di DATABASE_URL bila belum ada.
 * Jalankan: npm run db:create
 */
import "dotenv/config"
import postgres from "postgres"

const url = process.env.DATABASE_URL
if (!url) {
  console.error("DATABASE_URL belum diatur di .env")
  process.exit(1)
}

const target = new URL(url)
const dbName = decodeURIComponent(target.pathname.slice(1))
if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
  console.error(`Nama database tidak valid: "${dbName}"`)
  process.exit(1)
}

// Hubungkan ke database bawaan "postgres" untuk menjalankan CREATE DATABASE.
target.pathname = "/postgres"
const sql = postgres(target.toString(), { max: 1, onnotice: () => {} })

try {
  const rows = await sql`select 1 from pg_database where datname = ${dbName}`
  if (rows.length) {
    console.log(`Database "${dbName}" sudah ada.`)
  } else {
    await sql.unsafe(`create database "${dbName}"`)
    console.log(`Database "${dbName}" berhasil dibuat.`)
  }
} catch (error) {
  console.error("Gagal membuat database:", (error as Error).message)
  process.exitCode = 1
} finally {
  await sql.end()
}
