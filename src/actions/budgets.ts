"use server"

import { and, eq, isNull } from "drizzle-orm"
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
import { TOTAL_BUDGET } from "@/lib/budget"
import { isUuid, ownsCategory } from "@/server/ownership"

const budgetSchema = z.object({
  categoryId: z.union([z.literal(TOTAL_BUDGET), z.uuid()], "Pilih kategori"),
  amount: amountSchema,
  /** "all" = setiap bulan, "month" = khusus bulan yang sedang dibuka. */
  scope: z.enum(["all", "month"]),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Bulan tidak valid"),
  rollover: z
    .string()
    .optional()
    .transform((v) => v === "on"),
})

/** Buat atau perbarui anggaran bulanan (per kategori atau total). */
export async function saveBudget(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { amount, scope, month, rollover } = parsed.data
  const categoryId =
    parsed.data.categoryId === TOTAL_BUDGET ? null : parsed.data.categoryId

  if (categoryId && !(await ownsCategory(user.id, categoryId, "expense"))) {
    return { error: "Kategori tidak ditemukan" }
  }

  const sameCategory = and(
    eq(budgets.userId, user.id),
    categoryId ? eq(budgets.categoryId, categoryId) : isNull(budgets.categoryId)
  )

  await db.transaction(async (tx) => {
    await tx
      .insert(budgets)
      .values({
        userId: user.id,
        categoryId,
        month: scope === "month" ? month : null,
        amount,
        rollover,
      })
      .onConflictDoUpdate({
        target: [budgets.userId, budgets.categoryId, budgets.month],
        set: { amount, rollover },
      })

    // Beralih ke "setiap bulan": buang pengaturan khusus bulan ini agar
    // anggaran baru langsung berlaku.
    if (scope === "all") {
      await tx.delete(budgets).where(and(sameCategory, eq(budgets.month, month)))
    }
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
