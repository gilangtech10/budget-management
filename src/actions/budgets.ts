"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { budgets } from "@/db/schema"
import {
  amountSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { isUuid, ownsCategory } from "@/server/ownership"

const budgetSchema = z.object({
  categoryId: z.uuid("Pilih kategori"),
  amount: amountSchema,
})

/** Buat atau perbarui anggaran bulanan untuk sebuah kategori pengeluaran. */
export async function saveBudget(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { categoryId, amount } = parsed.data

  if (!(await ownsCategory(user.id, categoryId, "expense"))) {
    return { error: "Kategori tidak ditemukan" }
  }

  await db
    .insert(budgets)
    .values({ userId: user.id, categoryId, amount })
    .onConflictDoUpdate({
      target: [budgets.userId, budgets.categoryId],
      set: { amount },
    })

  revalidatePath("/", "layout")
  return { ok: true, message: "Anggaran disimpan" }
}

export async function deleteBudget(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Anggaran tidak ditemukan" }

  await db
    .delete(budgets)
    .where(and(eq(budgets.id, id), eq(budgets.userId, user.id)))

  revalidatePath("/", "layout")
  return { ok: true, message: "Anggaran dihapus" }
}
