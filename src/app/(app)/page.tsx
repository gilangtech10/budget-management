import Link from "next/link"
import { cn } from "@/lib/utils"

import { BalanceCard } from "@/components/app/balance-card"
import { BudgetProgress, budgetStatus } from "@/components/app/budget-progress"
import { EmptyState } from "@/components/app/empty-state"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { PageHeader } from "@/components/app/page-header"
import { Section } from "@/components/app/section"
import { TransactionItem } from "@/components/app/transaction-list"
import { AppMark, UserAvatar } from "@/components/app/user-avatar"
import { WalletAvatar } from "@/components/app/wallet-avatar"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { currentMonth } from "@/lib/date"
import {
  getBudgets,
  getMonthSummary,
  getTransactions,
  getWallets,
} from "@/server/queries"

export default async function HomePage() {
  const user = await requireUser()
  const month = currentMonth()

  const [wallets, summary, recent, budgets] = await Promise.all([
    getWallets(user.id),
    getMonthSummary(user.id, month),
    getTransactions(user.id, { limit: 5 }),
    getBudgets(user.id, month),
  ])

  const total = wallets.reduce((acc, w) => acc + w.balance, 0)
  const topBudgets = [...budgets.categories]
    .sort(
      (a, b) =>
        budgetStatus(b.spent, b.amount).pct - budgetStatus(a.spent, a.amount).pct
    )
    .slice(0, 3)

  return (
    <>
      <PageHeader
        large
        title="Dompetku"
        mark={<AppMark />}
        accessory={
          <Link href="/profil" aria-label="Profil" className="tap">
            <UserAvatar name={user.name} seed={user.id} />
          </Link>
        }
      />

      <main className="flex flex-col gap-8 px-4 pt-1 pb-24">
        <BalanceCard
          total={total}
          income={summary.income}
          expense={summary.expense}
        />

        <Section title="Dompet" href="/dompet" linkLabel="Kelola" variant="prominent">
          {/* Kartu mini yang bisa digeser, seperti tumpukan kartu di Wallet. */}
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4">
            {wallets.map((w) => (
              <Link
                key={w.id}
                href={`/dompet/${w.id}`}
                className="flex w-40 shrink-0 snap-start flex-col justify-between gap-7 rounded-3xl bg-card p-4 transition-transform active:scale-[0.97]"
              >
                <WalletAvatar name={w.name} logo={w.logo} className="justify-start" />
                <div className="min-w-0">
                  <p className="truncate text-footnote text-muted-foreground">{w.name}</p>
                  <Money
                    value={w.balance}
                    className={cn("text-callout font-semibold", w.balance < 0 && "text-expense")}
                  />
                </div>
              </Link>
            ))}
            <Link
              href="/dompet?baru=1"
              className="flex w-28 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-3xl border border-dashed border-separator text-footnote text-muted-foreground transition-transform active:scale-[0.97]"
            >
              <span aria-hidden className="text-title-2 leading-none font-light">
                +
              </span>
              Tambah
            </Link>
          </div>
        </Section>

        <Section title="Anggaran" href="/rencana" variant="prominent">
          {topBudgets.length ? (
            <List className="rounded-3xl">
              {topBudgets.map((b) => (
                <ListItem key={b.id} href="/rencana" chevron={false} contentClassName="py-3">
                  <BudgetProgress budget={b} />
                </ListItem>
              ))}
            </List>
          ) : (
            <EmptyState
              className="rounded-3xl"
              title="Belum ada anggaran"
              description="Atur batas pengeluaran per kategori agar keuangan tetap terkendali."
              action={
                <Button asChild size="sm" variant="secondary">
                  <Link href="/rencana">Atur Anggaran</Link>
                </Button>
              }
            />
          )}
        </Section>

        <Section title="Transaksi Terakhir" href="/transaksi" variant="prominent">
          {recent.length ? (
            <List className="rounded-3xl">
              {recent.map((tx) => (
                <TransactionItem key={tx.id} tx={tx} showDate />
              ))}
            </List>
          ) : (
            <EmptyState
              className="rounded-3xl"
              title="Belum ada transaksi"
              description="Ketuk tombol + di bawah untuk mencatat transaksi pertamamu."
            />
          )}
        </Section>
      </main>
    </>
  )
}
