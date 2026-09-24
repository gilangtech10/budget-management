import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cn } from "@/lib/utils"

import { deleteGoalEntry } from "@/actions/goals"
import { CashCard, CashHeadline, CashProgress } from "@/components/app/cash-card"
import { CategoryIcon } from "@/components/app/category-icon"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { EmptyState } from "@/components/app/empty-state"
import { GoalDrawer, GoalEntryActions } from "@/components/app/goal-forms"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { PageHeader } from "@/components/app/page-header"
import { Section } from "@/components/app/section"
import { requireUser } from "@/lib/auth/session"
import { daysUntil, formatDate, todayISO } from "@/lib/date"
import { formatRupiah } from "@/lib/format"
import { isUuid } from "@/server/ownership"
import { getGoal } from "@/server/queries"

export const metadata: Metadata = { title: "Target tabungan" }

export default async function GoalPage({ params }: PageProps<"/tabungan/[id]">) {
  const user = await requireUser()
  const { id } = await params
  if (!isUuid(id)) notFound()

  const goal = await getGoal(user.id, id)
  if (!goal) notFound()

  const pct = goal.targetAmount ? (goal.saved / goal.targetAmount) * 100 : 0
  const remaining = Math.max(goal.targetAmount - goal.saved, 0)
  const days = goal.deadline ? daysUntil(goal.deadline) : null
  // Saran setoran per bulan agar target tercapai tepat waktu.
  const monthsLeft = days !== null && days > 0 ? Math.max(days / 30.44, 1) : null
  const perMonth = monthsLeft && remaining > 0 ? Math.ceil(remaining / monthsLeft) : null

  return (
    <>
      <PageHeader
        title={goal.name}
        backHref="/rencana?tab=tabungan"
        action={<GoalDrawer goal={goal} />}
      />
      <main className="flex flex-col gap-6 px-4 pb-24">
        <CashCard className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <CashHeadline
              label="Terkumpul"
              value={goal.saved}
              caption={`dari ${formatRupiah(goal.targetAmount)}`}
            />
            <CategoryIcon icon={goal.icon} color={goal.color} className="rounded-full" />
          </div>
          <div>
            <CashProgress value={pct} />
            <p className="mt-2 text-caption-1 text-white/60">
              {pct >= 100 ? "Target tercapai" : `${pct.toFixed(1).replace(".", ",")}% tercapai`}
            </p>
          </div>
        </CashCard>

        <GoalEntryActions goalId={goal.id} today={todayISO()} saved={goal.saved} />

        <List>
          <ListItem title="Kekurangan" detail={formatRupiah(remaining)} />
          <ListItem
            title="Tenggat"
            detail={
              goal.deadline
                ? `${formatDate(goal.deadline)}${
                    days === null ? "" : days >= 0 ? ` · ${days} hari` : " · lewat"
                  }`
                : "—"
            }
          />
          {perMonth && (
            <ListItem title="Saran per bulan" detail={formatRupiah(perMonth)} />
          )}
        </List>

        <Section
          title="Riwayat"
          footer={goal.entries.length ? "Ketuk riwayat untuk menghapusnya." : undefined}
        >
          {goal.entries.length ? (
            <List>
              {goal.entries.map((e) => (
                <ConfirmDelete
                  key={e.id}
                  title="Hapus riwayat?"
                  description="Saldo target akan disesuaikan."
                  onDelete={deleteGoalEntry.bind(null, goal.id, e.id)}
                  trigger={
                    <ListItem pressable chevron={false}>
                      <div className="min-w-0 flex-1">
                        <p className="text-body">
                          {e.amount >= 0 ? "Setoran" : "Penarikan"}
                        </p>
                        <p className="truncate text-subhead text-muted-foreground">
                          {formatDate(e.date)}
                          {e.note ? ` · ${e.note}` : ""}
                        </p>
                      </div>
                      <Money
                        value={e.amount}
                        sign
                        className={cn(
                          "shrink-0 text-body font-semibold",
                          e.amount >= 0 ? "text-income" : "text-expense"
                        )}
                      />
                    </ListItem>
                  }
                />
              ))}
            </List>
          ) : (
            <EmptyState title="Belum ada setoran" />
          )}
        </Section>
      </main>
    </>
  )
}
