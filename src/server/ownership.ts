import "server-only"

import { and, eq, inArray } from "drizzle-orm"
import { z } from "zod"

import { db } from "@/db"
import { categories, wallets, type CategoryType } from "@/db/schema"

export function isUuid(value: unknown): value is string {
  return z.uuid().safeParse(value).success
}

/** Pastikan semua dompet milik user. */
export async function ownsWallets(userId: string, ids: string[]) {
  const unique = [...new Set(ids)]
  const rows = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.userId, userId), inArray(wallets.id, unique)))
  return rows.length === unique.length
}

/** Pastikan kategori milik user dan bertipe sesuai. */
export async function ownsCategory(
  userId: string,
  id: string,
  type: CategoryType
) {
  const row = await db.query.categories.findFirst({
    where: and(
      eq(categories.id, id),
      eq(categories.userId, userId),
      eq(categories.type, type)
    ),
    columns: { id: true },
  })
  return Boolean(row)
}
