import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CashCard, CashHeadline, CashStat } from "@/components/app/cash-card"
import { EmptyState } from "@/components/app/empty-state"
import { PageHeader } from "@/components/app/page-header"
import { PeriodSwitcher } from "@/components/app/period-switcher"
import { TransactionList } from "@/components/app/transaction-list"
import { WalletActions } from "@/components/app/wallet-actions"
import { requireUser } from "@/lib/auth/session"
import { WALLET_TYPES } from "@/lib/icons"
import { parsePeriod } from "@/lib/period"
import { isUuid } from "@/server/ownership"
import { getTransactions, getWalletFlow, getWallets } from "@/server/queries"

export const metadata: Metadata = { title: "Dompet" }

export default async function WalletDetailPage({
  params,
  searchParams,
}: PageProps<"/dompet/[id]">) {
  const user = await requireUser()
  const { id } = await params
  if (!isUuid(id)) notFound()
  const period = parsePeriod(await searchParams)

  const [wallets, flow, transactions] = await Promise.all([
    getWallets(user.id),
    getWalletFlow(user.id, id, period),
    getTransactions(user.id, { walletId: id, range: period }),
  ])
  const wallet = wallets.find((w) => w.id === id)
  if (!wallet) notFound()

  return (
    <>
      <PageHeader title={wallet.name} backHref="/dompet" />
      <main className="flex flex-col gap-6 px-4 pb-24">
        <CashCard>
          <CashHeadline
            label="Saldo saat ini"
            value={wallet.balance}
            caption={WALLET_TYPES[wallet.type].label}
          />
          <div className="mt-4 border-t-[0.5px] border-white/15 pt-3">
            <PeriodSwitcher period={period} basePath={`/dompet/${id}`} />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <CashStat arrow="up" label="Masuk" value={flow.inflow} />
              <CashStat
                arrow="down"
                label="Keluar"
                value={flow.outflow}
                className="border-l-[0.5px] border-white/15 pl-3"
              />
            </div>
          </div>
        </CashCard>

        <WalletActions wallet={wallet} canDelete={wallets.length > 1} />

        {transactions.length ? (
          <TransactionList transactions={transactions} walletId={id} />
        ) : (
          <EmptyState
            title="Belum ada mutasi"
            description="Tidak ada transaksi di dompet ini pada periode ini."
          />
        )}
      </main>
    </>
  )
}
