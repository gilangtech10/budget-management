import type { Metadata } from "next"

import { TransactionForm } from "@/components/app/transaction-form"
import type { TransactionType } from "@/db/schema"
import { requireUser } from "@/lib/auth/session"
import { todayISO } from "@/lib/date"
import { getCategories, getWallets } from "@/server/queries"

export const metadata: Metadata = { title: "Tambah transaksi" }

const TYPES: TransactionType[] = ["expense", "income", "transfer"]

export default async function NewTransactionPage({
  searchParams,
}: PageProps<"/transaksi/baru">) {
  const user = await requireUser()
  const { type } = await searchParams
  const defaultType = TYPES.find((t) => t === type) ?? "expense"

  const [categories, wallets] = await Promise.all([
    getCategories(user.id),
    getWallets(user.id),
  ])

  return (
    <TransactionForm
      defaultType={defaultType}
      categories={categories}
      wallets={wallets}
      today={todayISO()}
    />
  )
}
