"use server"

import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import { redirect } from "next/navigation"
import { z } from "zod"

import { db } from "@/db"
import { DEFAULT_CATEGORIES } from "@/db/defaults"
import { categories, users, wallets } from "@/db/schema"
import {
  usernameSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { createSession, deleteSession } from "@/lib/auth/session"

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  username: usernameSchema,
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
})

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
})

export async function register(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { name, username, password } = parsed.data

  const existing = await db.query.users.findFirst({
    where: eq(users.username, username),
    columns: { id: true },
  })
  if (existing) {
    return { fieldErrors: { username: ["Username sudah dipakai"] } }
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const userId = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name, username, passwordHash })
      .returning({ id: users.id })

    await tx
      .insert(categories)
      .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: user.id })))
    await tx
      .insert(wallets)
      .values({ userId: user.id, name: "Tunai", type: "cash", color: "#10b981" })

    return user.id
  })

  await createSession(userId)
  redirect("/")
}

export async function login(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { username, password } = parsed.data

  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
    columns: { id: true, passwordHash: true },
  })

  const valid = user && (await bcrypt.compare(password, user.passwordHash))
  if (!valid) return { error: "Username atau password salah" }

  await createSession(user.id)
  redirect("/")
}

export async function logout() {
  await deleteSession()
  redirect("/login")
}

