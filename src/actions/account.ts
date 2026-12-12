"use server"

import bcrypt from "bcryptjs"
import { and, eq, ne } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { db } from "@/db"
import { users } from "@/db/schema"
import {
  usernameSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import {
  deleteOtherSessions,
  deleteSession,
  requireUser,
} from "@/lib/auth/session"
import { DEMO_MODE } from "@/lib/demo"

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  username: usernameSchema,
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: z.string().min(8, "Password minimal 8 karakter").max(72),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak sama",
  })

const deleteSchema = z.object({
  password: z.string().min(1, "Password wajib diisi"),
})

async function checkPassword(userId: string, password: string) {
  const row = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { passwordHash: true },
  })
  return Boolean(row && (await bcrypt.compare(password, row.passwordHash)))
}

export async function updateProfile(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = profileSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { name, username } = parsed.data

  const taken = await db.query.users.findFirst({
    where: and(eq(users.username, username), ne(users.id, user.id)),
    columns: { id: true },
  })
  if (taken) return { fieldErrors: { username: ["Username sudah dipakai"] } }

  await db.update(users).set({ name, username }).where(eq(users.id, user.id))

  revalidatePath("/", "layout")
  return { ok: true, message: "Profil diperbarui" }
}

export async function changePassword(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { currentPassword, newPassword } = parsed.data

  if (!(await checkPassword(user.id, currentPassword))) {
    return { fieldErrors: { currentPassword: ["Password saat ini salah"] } }
  }

  const passwordHash = await bcrypt.hash(newPassword, 10)
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id))
  await deleteOtherSessions(user.id)

  return {
    ok: true,
    message: "Password diganti. Perangkat lain telah dikeluarkan.",
  }
}

/** Hapus akun beserta seluruh datanya (cascade di database). */
export async function deleteAccount(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  if (DEMO_MODE) return { error: "Akun demo tidak bisa dihapus" }
  const parsed = deleteSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  if (!(await checkPassword(user.id, parsed.data.password))) {
    return { fieldErrors: { password: ["Password salah"] } }
  }

  await db.delete(users).where(eq(users.id, user.id))
  await deleteSession()
  redirect("/login")
}
