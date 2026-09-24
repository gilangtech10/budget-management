import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { TransactionForm } from "@/components/app/transaction-form"
import { requireUser } from "@/lib/auth/session"
import { todayISO } from "@/lib/date"
import { isUuid } from "@/server/ownership"
import { getCategories, getTransaction, getWallets } from "@/server/queries"

export const metadata: Metadata = { title: "Edit transaksi" }

export default async function EditTransactionPage({
  params,
}: PageProps<"/transaksi/[id]">) {
  const user = await requireUser()
  const { id } = await params
  if (!isUuid(id)) notFound()

  const [transaction, categories, wallets] = await Promise.all([
    getTransaction(user.id, id),
    getCategories(user.id),
    getWallets(user.id),
  ])
  if (!transaction) notFound()

  return (
    <TransactionForm
      transaction={transaction}
      categories={categories}
      wallets={wallets}
      today={todayISO()}
    />
  )
}
