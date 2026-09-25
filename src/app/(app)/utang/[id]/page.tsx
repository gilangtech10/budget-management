import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cn } from "@/lib/utils"

import { deleteDebtPayment } from "@/actions/debts"
import { CashCard, CashHeadline, CashProgress } from "@/components/app/cash-card"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { DebtDrawer, DebtPaymentAction } from "@/components/app/debt-forms"
import { EmptyState } from "@/components/app/empty-state"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { PageHeader } from "@/components/app/page-header"
import { Section } from "@/components/app/section"
import { requireUser } from "@/lib/auth/session"
import { formatDate, todayISO } from "@/lib/date"
import { debtTitle, dueStatus } from "@/lib/debt"
import { formatRupiah } from "@/lib/format"
import { isUuid } from "@/server/ownership"
import { getDebt } from "@/server/queries"

export const metadata: Metadata = { title: "Utang & piutang" }

export default async function DebtPage({ params }: PageProps<"/utang/[id]">) {
  const user = await requireUser()
  const { id } = await params
  if (!isUuid(id)) notFound()

  const debt = await getDebt(user.id, id)
  if (!debt) notFound()

  const today = todayISO()
  const pct = debt.amount ? (debt.paid / debt.amount) * 100 : 0
  const status = dueStatus(debt.dueDate, debt.settled)
  const isPayable = debt.kind === "payable"

  return (
    <>
      <PageHeader
        title={debtTitle(debt.kind, debt.person)}
        backHref="/rencana?tab=utang"
        action={<DebtDrawer debt={debt} today={today} />}
      />
      <main className="flex flex-col gap-6 px-4 pb-24">
        <CashCard className="flex flex-col gap-4">
          <CashHeadline
            label={isPayable ? "Sisa utang" : "Sisa piutang"}
            value={debt.remaining}
            caption={`dari ${formatRupiah(debt.amount)}`}
          />
          <div>
            <CashProgress value={pct} />
            <p className="mt-2 text-caption-1 text-white/60">
              {debt.settled
                ? "Lunas"
                : `${formatRupiah(debt.paid)} ${isPayable ? "sudah dibayar" : "sudah diterima"}`}
            </p>
          </div>
        </CashCard>

        <DebtPaymentAction debtId={debt.id} remaining={debt.remaining} today={today} />

        <List>
          <ListItem title={isPayable ? "Pemberi pinjaman" : "Peminjam"} detail={debt.person} />
          <ListItem title="Tanggal" detail={formatDate(debt.date)} />
          <ListItem
            title="Jatuh tempo"
            detail={debt.dueDate ? formatDate(debt.dueDate) : "—"}
          />
          <ListItem
            title="Status"
            detail={
              <span className={cn(status.overdue && "text-destructive")}>
                {status.label}
              </span>
            }
          />
          {debt.note && <ListItem title="Catatan" detail={debt.note} />}
        </List>

        <Section
          title="Riwayat pembayaran"
          footer={debt.payments.length ? "Ketuk riwayat untuk menghapusnya." : undefined}
        >
          {debt.payments.length ? (
            <List>
              {debt.payments.map((p) => (
                <ConfirmDelete
                  key={p.id}
                  title="Hapus pembayaran?"
                  description="Sisa utang/piutang akan disesuaikan."
                  onDelete={deleteDebtPayment.bind(null, debt.id, p.id)}
                  trigger={
                    <ListItem pressable chevron={false}>
                      <div className="min-w-0 flex-1">
                        <p className="text-body">{isPayable ? "Dibayar" : "Diterima"}</p>
                        <p className="truncate text-subhead text-muted-foreground">
                          {formatDate(p.date)}
                          {p.note ? ` · ${p.note}` : ""}
                        </p>
                      </div>
                      <Money value={p.amount} className="shrink-0 text-body font-semibold" />
                    </ListItem>
                  }
                />
              ))}
            </List>
          ) : (
            <EmptyState title="Belum ada pembayaran" />
          )}
        </Section>
      </main>
    </>
  )
}
