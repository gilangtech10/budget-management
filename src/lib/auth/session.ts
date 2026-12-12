import "server-only"

import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { and, asc, eq, gt, ne } from "drizzle-orm"

import { db } from "@/db"
import { sessions, users } from "@/db/schema"
import { DEMO_MODE } from "@/lib/demo"
import { syncRecurring } from "@/server/recurring"

export const SESSION_COOKIE = "session"
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 hari

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  })
}

export async function deleteSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
  }
  cookieStore.delete(SESSION_COOKIE)
}

/** Keluarkan user dari semua perangkat lain, mis. setelah ganti password. */
export async function deleteOtherSessions(userId: string) {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  await db
    .delete(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        token ? ne(sessions.id, hashToken(token)) : undefined
      )
    )
}

/** User yang sedang login, atau null. Di-cache per request. */
export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies()

  // Mode demo: semua pengunjung otomatis masuk sebagai akun demo (user pertama).
  if (DEMO_MODE) {
    const [demo] = await db
      .select({ id: users.id, name: users.name, username: users.username })
      .from(users)
      .orderBy(asc(users.createdAt))
      .limit(1)
    return demo ?? null
  }

  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null

  const [row] = await db
    .select({ id: users.id, name: users.name, username: users.username })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date()))
    )
    .limit(1)

  return row ?? null
})

/**
 * Wajib login; redirect ke /login bila belum. Sekalian membuat transaksi
 * berulang yang jatuh tempo, agar data yang dibaca sesudahnya sudah lengkap.
 */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  await syncRecurring(user.id)
  return user
}
