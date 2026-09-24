"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { categories } from "@/db/schema"
import {
  colorSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { ICON_KEYS } from "@/lib/icons"
import { isUuid } from "@/server/ownership"

const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(40),
  type: z.enum(["income", "expense"]),
  icon: z.string().refine((v) => ICON_KEYS.includes(v), "Ikon tidak valid"),
  color: colorSchema,
})

export async function saveCategory(
  id: string | null,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = categorySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  if (id) {
    if (!isUuid(id)) return { error: "Kategori tidak ditemukan" }
    // Tipe kategori tidak diubah saat edit agar transaksi lama tetap konsisten.
    const { name, icon, color } = parsed.data
    await db
      .update(categories)
      .set({ name, icon, color })
      .where(and(eq(categories.id, id), eq(categories.userId, user.id)))
  } else {
    await db.insert(categories).values({ ...parsed.data, userId: user.id })
  }

  revalidatePath("/", "layout")
  return {
    ok: true,
    message: id ? "Kategori diperbarui" : "Kategori ditambahkan",
  }
}

export async function deleteCategory(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Kategori tidak ditemukan" }

  await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, user.id)))

  revalidatePath("/", "layout")
  return { ok: true, message: "Kategori dihapus" }
}
