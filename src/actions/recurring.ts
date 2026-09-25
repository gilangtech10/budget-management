"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { recurringTransactions } from "@/db/schema"
import {
  amountSchema,
  optionalText,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { isUuid } from "@/server/ownership"

const recurringSchema = z.object({
  amount: amountSchema,
  note: optionalText(200),
})

/** Ubah nominal/catatan untuk kejadian berikutnya; transaksi lama tidak berubah. */
export async function updateRecurring(
  id: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Transaksi berulang tidak ditemukan" }
  const parsed = recurringSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  const updated = await db
    .update(recurringTransactions)
    .set(parsed.data)
    .where(
      and(
        eq(recurringTransactions.id, id),
        eq(recurringTransactions.userId, user.id)
      )
    )
    .returning({ id: recurringTransactions.id })
  if (!updated.length) return { error: "Transaksi berulang tidak ditemukan" }

  revalidatePath("/", "layout")
  return { ok: true, message: "Transaksi berulang diperbarui" }
}

/** Hentikan pengulangan. Transaksi yang sudah tercatat tetap ada. */
export async function deleteRecurring(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Transaksi berulang tidak ditemukan" }

  await db
    .delete(recurringTransactions)
    .where(
      and(
        eq(recurringTransactions.id, id),
        eq(recurringTransactions.userId, user.id)
      )
    )

  revalidatePath("/", "layout")
  return { ok: true, message: "Pengulangan dihentikan" }
}
