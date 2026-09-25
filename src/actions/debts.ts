"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { db } from "@/db"
import { debtPayments, debts } from "@/db/schema"
import {
  amountSchema,
  isoDateSchema,
  optionalText,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { formatRupiah } from "@/lib/format"
import { isUuid } from "@/server/ownership"
import { getDebt } from "@/server/queries"

const debtSchema = z.object({
  kind: z.enum(["payable", "receivable"]),
  person: z.string().trim().min(1, "Nama wajib diisi").max(60),
  amount: amountSchema,
  date: isoDateSchema,
  dueDate: z
    .union([isoDateSchema, z.literal("")])
    .optional()
    .transform((v) => v || null),
  note: optionalText(200),
})

const paymentSchema = z.object({
  amount: amountSchema,
  date: isoDateSchema,
  note: optionalText(120),
})

async function findOwnedDebt(userId: string, id: string) {
  if (!isUuid(id)) return null
  return db.query.debts.findFirst({
    where: and(eq(debts.id, id), eq(debts.userId, userId)),
    columns: { id: true },
  })
}

export async function saveDebt(
  id: string | null,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = debtSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  if (id) {
    const existing = isUuid(id) ? await getDebt(user.id, id) : null
    if (!existing) return { error: "Catatan tidak ditemukan" }
    if (parsed.data.amount < existing.paid) {
      return {
        fieldErrors: {
          amount: [`Tidak boleh kurang dari yang sudah dibayar (${formatRupiah(existing.paid)})`],
        },
      }
    }
    await db.update(debts).set(parsed.data).where(eq(debts.id, id))
  } else {
    await db.insert(debts).values({ ...parsed.data, userId: user.id })
  }

  revalidatePath("/", "layout")
  return { ok: true, message: id ? "Catatan diperbarui" : "Catatan disimpan" }
}

export async function deleteDebt(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!(await findOwnedDebt(user.id, id))) {
    return { error: "Catatan tidak ditemukan" }
  }

  await db.delete(debts).where(eq(debts.id, id))

  revalidatePath("/", "layout")
  redirect("/rencana?tab=utang")
}

export async function addDebtPayment(
  debtId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const debt = isUuid(debtId) ? await getDebt(user.id, debtId) : null
  if (!debt) return { error: "Catatan tidak ditemukan" }

  const parsed = paymentSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  if (parsed.data.amount > debt.remaining) {
    return {
      fieldErrors: {
        amount: [`Melebihi sisa ${formatRupiah(debt.remaining)}`],
      },
    }
  }

  await db.insert(debtPayments).values({ ...parsed.data, debtId })

  revalidatePath("/", "layout")
  const settled = parsed.data.amount === debt.remaining
  return { ok: true, message: settled ? "Lunas!" : "Pembayaran dicatat" }
}

export async function deleteDebtPayment(
  debtId: string,
  paymentId: string
): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(paymentId) || !(await findOwnedDebt(user.id, debtId))) {
    return { error: "Pembayaran tidak ditemukan" }
  }

  await db
    .delete(debtPayments)
    .where(and(eq(debtPayments.id, paymentId), eq(debtPayments.debtId, debtId)))

  revalidatePath("/", "layout")
  return { ok: true, message: "Pembayaran dihapus" }
}
