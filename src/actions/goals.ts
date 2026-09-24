"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { db } from "@/db"
import { goalEntries, goals } from "@/db/schema"
import {
  amountSchema,
  colorSchema,
  isoDateSchema,
  optionalText,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { ICON_KEYS } from "@/lib/icons"
import { isUuid } from "@/server/ownership"

const goalSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(60),
  targetAmount: amountSchema,
  deadline: z
    .union([isoDateSchema, z.literal("")])
    .optional()
    .transform((v) => v || null),
  icon: z.string().refine((v) => ICON_KEYS.includes(v), "Ikon tidak valid"),
  color: colorSchema,
})

const entrySchema = z.object({
  direction: z.enum(["deposit", "withdraw"]),
  amount: amountSchema,
  date: isoDateSchema,
  note: optionalText(120),
})

async function findOwnedGoal(userId: string, id: string) {
  if (!isUuid(id)) return null
  return db.query.goals.findFirst({
    where: and(eq(goals.id, id), eq(goals.userId, userId)),
    columns: { id: true },
  })
}

export async function saveGoal(
  id: string | null,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = goalSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  if (id) {
    if (!(await findOwnedGoal(user.id, id))) {
      return { error: "Target tidak ditemukan" }
    }
    await db.update(goals).set(parsed.data).where(eq(goals.id, id))
  } else {
    await db.insert(goals).values({ ...parsed.data, userId: user.id })
  }

  revalidatePath("/", "layout")
  return { ok: true, message: id ? "Target diperbarui" : "Target dibuat" }
}

export async function deleteGoal(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!(await findOwnedGoal(user.id, id))) {
    return { error: "Target tidak ditemukan" }
  }

  await db.delete(goals).where(eq(goals.id, id))

  revalidatePath("/", "layout")
  redirect("/rencana?tab=tabungan")
}

export async function addGoalEntry(
  goalId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  if (!(await findOwnedGoal(user.id, goalId))) {
    return { error: "Target tidak ditemukan" }
  }

  const parsed = entrySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)
  const { direction, amount, date, note } = parsed.data

  await db.insert(goalEntries).values({
    goalId,
    amount: direction === "withdraw" ? -amount : amount,
    date,
    note,
  })

  revalidatePath("/", "layout")
  return {
    ok: true,
    message: direction === "withdraw" ? "Dana ditarik" : "Dana ditambahkan",
  }
}

export async function deleteGoalEntry(
  goalId: string,
  entryId: string
): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(entryId) || !(await findOwnedGoal(user.id, goalId))) {
    return { error: "Riwayat tidak ditemukan" }
  }

  await db
    .delete(goalEntries)
    .where(and(eq(goalEntries.id, entryId), eq(goalEntries.goalId, goalId)))

  revalidatePath("/", "layout")
  return { ok: true, message: "Riwayat dihapus" }
}
