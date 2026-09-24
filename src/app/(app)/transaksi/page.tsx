import type { Metadata } from "next"

import { CashCard, CashStat } from "@/components/app/cash-card"
import { EmptyState } from "@/components/app/empty-state"
import { PeriodSwitcher } from "@/components/app/period-switcher"
import { SegmentedControl } from "@/components/app/segmented-control"
import { TransactionList } from "@/components/app/transaction-list"
import type { TransactionType } from "@/db/schema"
import { requireUser } from "@/lib/auth/session"
import { parsePeriod, periodParams } from "@/lib/period"
import { getSummary, getTransactions } from "@/server/queries"

export const metadata: Metadata = { title: "Transaksi" }

const FILTERS: { value: TransactionType | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "expense", label: "Keluar" },
  { value: "income", label: "Masuk" },
  { value: "transfer", label: "Transfer" },
]

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/transaksi">) {
  const user = await requireUser()
  const sp = await searchParams
  const period = parsePeriod(sp)
  const type = FILTERS.find((f) => f.value !== "all" && f.value === sp.type)
    ?.value as TransactionType | undefined

  const [transactions, summary] = await Promise.all([
    getTransactions(user.id, { range: period, type }),
    getSummary(user.id, period),
  ])
  const net = summary.income - summary.expense

  const filterHref = (value: string) => {
    const search = new URLSearchParams()
    for (const [k, v] of Object.entries(periodParams(period))) if (v) search.set(k, v)
    if (value !== "all") search.set("type", value)
    const qs = search.toString()
    return qs ? `/transaksi?${qs}` : "/transaksi"
  }

  return (
    <>
      {/* Tanpa judul besar: tab bar sudah menandai halaman ini. */}
      <h1 className="sr-only">Transaksi</h1>
      <main className="pt-safe flex flex-col gap-5 px-4 pb-24">
        <CashCard className="mt-3 pt-3">
          <PeriodSwitcher period={period} basePath="/transaksi" params={{ type }} />
          <div className="mt-3 grid grid-cols-3 gap-3 border-t-[0.5px] border-white/15 pt-3">
            <CashStat arrow="up" label="Masuk" value={summary.income} />
            <CashStat
              arrow="down"
              label="Keluar"
              value={summary.expense}
              className="border-l-[0.5px] border-white/15 pl-3"
            />
            <CashStat
              label="Selisih"
              value={net}
              className="border-l-[0.5px] border-white/15 pl-3"
            />
          </div>
        </CashCard>

        <SegmentedControl
          label="Filter jenis transaksi"
          items={FILTERS.map((f) => ({ ...f, href: filterHref(f.value) }))}
          value={type ?? "all"}
        />

        {transactions.length ? (
          <TransactionList transactions={transactions} />
        ) : (
          <EmptyState
            title="Tidak ada transaksi"
            description="Belum ada transaksi yang tercatat pada periode ini."
          />
        )}
      </main>
    </>
  )
}
