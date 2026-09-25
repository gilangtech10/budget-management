import type { Metadata } from "next"

import { CashCard, CashStat } from "@/components/app/cash-card"
import { EmptyState } from "@/components/app/empty-state"
import { PeriodSwitcher } from "@/components/app/period-switcher"
import { SegmentedControl } from "@/components/app/segmented-control"
import { TransactionFilters } from "@/components/app/transaction-filters"
import { TransactionList } from "@/components/app/transaction-list"
import type { TransactionType } from "@/db/schema"
import { requireUser } from "@/lib/auth/session"
import { parsePeriod, periodParams } from "@/lib/period"
import { isUuid } from "@/server/ownership"
import {
  getCategories,
  getSummary,
  getTransactions,
  getWallets,
} from "@/server/queries"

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
  const search = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : ""
  const walletId = isUuid(sp.dompet) ? sp.dompet : undefined
  const categoryId = isUuid(sp.kategori) ? sp.kategori : undefined
  const filter = { type, walletId, categoryId, search: search || undefined }

  const [transactions, summary, wallets, categories] = await Promise.all([
    getTransactions(user.id, { ...filter, range: period }),
    getSummary(user.id, period, filter),
    getWallets(user.id),
    getCategories(user.id),
  ])
  const net = summary.income - summary.expense
  const isFiltered = Boolean(walletId || categoryId || search)

  // Parameter yang dipertahankan saat berpindah periode/jenis.
  const keep = {
    type,
    q: search || undefined,
    dompet: walletId,
    kategori: categoryId,
  }

  const filterHref = (value: string) => {
    const qs = new URLSearchParams()
    const params = {
      ...keep,
      ...periodParams(period),
      type: value === "all" ? undefined : value,
      // Kategori pemasukan & pengeluaran berbeda, jadi lepas saat ganti jenis.
      kategori: undefined,
    }
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v)
    return qs.size ? `/transaksi?${qs}` : "/transaksi"
  }

  const exportParams = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...keep, ...periodParams(period) })) {
    if (v) exportParams.set(k, v)
  }
  if (period.kind === "week") exportParams.set("w", period.key)
  else exportParams.set("m", period.key)

  return (
    <>
      {/* Tanpa judul besar: tab bar sudah menandai halaman ini. */}
      <h1 className="sr-only">Transaksi</h1>
      <main className="pt-safe flex flex-col gap-5 px-4 pb-24">
        <CashCard className="mt-3 pt-3">
          <PeriodSwitcher period={period} basePath="/transaksi" params={keep} />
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

        <TransactionFilters
          wallets={wallets.map(({ id, name, logo }) => ({ id, name, logo }))}
          categories={categories
            .filter((c) => (type === "transfer" ? false : !type || c.type === type))
            .map(({ id, name, icon, color }) => ({ id, name, icon, color }))}
        />

        <SegmentedControl
          label="Filter jenis transaksi"
          items={FILTERS.map((f) => ({ ...f, href: filterHref(f.value) }))}
          value={type ?? "all"}
        />

        {transactions.length ? (
          <>
            <TransactionList transactions={transactions} walletId={walletId} />
            <a
              href={`/ekspor?${exportParams}`}
              download
              className="tap mx-auto text-footnote text-primary"
            >
              Ekspor {transactions.length} transaksi ke CSV
            </a>
          </>
        ) : (
          <EmptyState
            title={isFiltered ? "Tidak ada yang cocok" : "Tidak ada transaksi"}
            description={
              isFiltered
                ? "Coba kata kunci atau filter lain, atau pilih periode berbeda."
                : "Belum ada transaksi yang tercatat pada periode ini."
            }
          />
        )}
      </main>
    </>
  )
}
