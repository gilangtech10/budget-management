import { ArrowLeftRight } from "lucide-react"
import { cn } from "@/lib/utils"

import { CategoryIcon } from "@/components/app/category-icon"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { Section } from "@/components/app/section"
import { formatDayLabel } from "@/lib/date"
import type { TransactionRow } from "@/server/queries"

/** Baris transaksi ala "Latest Transactions" di Apple Cash. */
export function TransactionItem({
  tx,
  showDate = false,
  walletId,
}: {
  tx: TransactionRow
  /** Tambahkan hari ("Hari ini", "Kemarin") di subjudul, untuk daftar tanpa grup tanggal. */
  showDate?: boolean
  /** Sudut pandang dompet: transfer masuk bertanda +, keluar bertanda −. */
  walletId?: string
}) {
  const isTransfer = tx.type === "transfer"
  const title = isTransfer
    ? "Transfer"
    : (tx.categoryName ?? "Tanpa kategori")
  const detail = isTransfer
    ? `${tx.walletName} → ${tx.toWalletName}`
    : tx.note || tx.walletName
  const subtitle = showDate ? `${detail} · ${formatDayLabel(tx.date)}` : detail
  const incoming =
    tx.type === "income" || (isTransfer && walletId === tx.toWalletId)
  const outgoing =
    tx.type === "expense" || (isTransfer && walletId === tx.walletId)
  const signed = outgoing ? -tx.amount : tx.amount

  return (
    <ListItem
      href={`/transaksi/${tx.id}`}
      chevron={false}
      leading={
        <CategoryIcon
          icon={isTransfer ? ArrowLeftRight : (tx.categoryIcon ?? "ellipsis")}
          color={isTransfer ? "#8e8e93" : (tx.categoryColor ?? "#8e8e93")}
          className="rounded-full"
        />
      }
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-callout font-semibold">{title}</p>
        <p className="truncate text-footnote text-muted-foreground">{subtitle}</p>
      </div>
      <Money
        value={signed}
        sign={incoming}
        className={cn(
          "shrink-0 text-callout font-semibold",
          incoming && "text-income"
        )}
      />
    </ListItem>
  )
}

/** Daftar transaksi yang dikelompokkan per tanggal. */
export function TransactionList({
  transactions,
  walletId,
}: {
  transactions: TransactionRow[]
  walletId?: string
}) {
  const groups = new Map<string, TransactionRow[]>()
  for (const tx of transactions) {
    const list = groups.get(tx.date) ?? []
    list.push(tx)
    groups.set(tx.date, list)
  }

  return (
    <div className="flex flex-col gap-6">
      {[...groups].map(([date, items]) => (
        <Section key={date} title={formatDayLabel(date)}>
          <List className="rounded-3xl">
            {items.map((tx) => (
              <TransactionItem key={tx.id} tx={tx} walletId={walletId} />
            ))}
          </List>
        </Section>
      ))}
    </div>
  )
}
