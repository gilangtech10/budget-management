import type { Metadata } from "next"

import { BudgetSection } from "@/components/app/budget-section"
import { CashCard, CashHeadline } from "@/components/app/cash-card"
import { CategoryIcon } from "@/components/app/category-icon"
import { DebtDrawer } from "@/components/app/debt-forms"
import { EmptyState } from "@/components/app/empty-state"
import { GoalDrawer } from "@/components/app/goal-forms"
import { List, ListItem } from "@/components/app/list"
import { PeriodSwitcher } from "@/components/app/period-switcher"
import { Section } from "@/components/app/section"
import { SegmentedControl } from "@/components/app/segmented-control"
import { Progress } from "@/components/ui/progress"
import { requireUser } from "@/lib/auth/session"
import { daysUntil, formatMonth, parseMonth, todayISO } from "@/lib/date"
import { debtTitle, dueStatus } from "@/lib/debt"
import { parsePeriod } from "@/lib/period"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  getBudgets,
  getCategories,
  getDebts,
  getGoals,
  type DebtRow,
  type GoalRow,
} from "@/server/queries"

export const metadata: Metadata = { title: "Rencana" }

export default async function PlanPage({ searchParams }: PageProps<"/rencana">) {
  const user = await requireUser()
  const sp = await searchParams
  const tab = sp.tab === "tabungan" || sp.tab === "utang" ? sp.tab : "anggaran"
  const month = parseMonth(sp.m)

  return (
    <>
      {/* Tanpa judul besar: tab bar sudah menandai halaman ini. */}
      <h1 className="sr-only">Rencana</h1>
      <main className="pt-safe flex flex-col gap-6 px-4 pb-24">
        <SegmentedControl
          className="mt-3"
          label="Jenis rencana"
          items={[
            { value: "anggaran", label: "Anggaran", href: "/rencana" },
            { value: "tabungan", label: "Tabungan", href: "/rencana?tab=tabungan" },
            { value: "utang", label: "Utang", href: "/rencana?tab=utang" },
          ]}
          value={tab}
        />

        {tab === "anggaran" && <BudgetTab userId={user.id} month={month} />}
        {tab === "tabungan" && <GoalsTab userId={user.id} />}
        {tab === "utang" && <DebtsTab userId={user.id} />}
      </main>
    </>
  )
}

async function BudgetTab({ userId, month }: { userId: string; month: string }) {
  const [budgets, expenseCategories] = await Promise.all([
    getBudgets(userId, month),
    getCategories(userId, "expense"),
  ])

  return (
    <BudgetSection
      month={month}
      monthLabel={formatMonth(month).split(" ")[0]}
      total={budgets.total}
      budgets={budgets.categories}
      expenseCategories={expenseCategories}
      monthSwitcher={
        <PeriodSwitcher
          period={parsePeriod({ m: month })}
          basePath="/rencana"
          allowWeek={false}
        />
      }
    />
  )
}

async function GoalsTab({ userId }: { userId: string }) {
  const goals = await getGoals(userId)
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0)

  return (
    <>
      {goals.length > 0 && (
        <CashCard>
          <CashHeadline
            label="Total tabungan"
            value={totalSaved}
            caption={`${goals.length} target aktif`}
          />
        </CashCard>
      )}

      {goals.length ? (
        <Section title="Target">
          <List>
            {goals.map((g) => (
              <GoalRowItem key={g.id} goal={g} />
            ))}
          </List>
        </Section>
      ) : (
        <EmptyState
          title="Belum ada target"
          description="Buat target tabungan, misalnya dana darurat atau liburan, lalu pantau progresnya."
        />
      )}

      <GoalDrawer />
    </>
  )
}

function GoalRowItem({ goal }: { goal: GoalRow }) {
  const pct = goal.targetAmount ? (goal.saved / goal.targetAmount) * 100 : 0
  const done = goal.saved >= goal.targetAmount
  const days = goal.deadline ? daysUntil(goal.deadline) : null
  const status = done
    ? "Target tercapai"
    : days === null
      ? "Tanpa tenggat"
      : days >= 0
        ? `${days} hari lagi`
        : "Lewat tenggat"

  return (
    <ListItem
      href={`/tabungan/${goal.id}`}
      leading={<CategoryIcon icon={goal.icon} color={goal.color} />}
      contentClassName="py-3"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-body">{goal.name}</p>
          <p className="shrink-0 text-subhead text-muted-foreground tabular-nums">
            {Math.min(Math.round(pct), 999)}%
          </p>
        </div>
        <Progress
          value={Math.min(pct, 100)}
          className="my-2 h-1.5 *:data-[slot=progress-indicator]:rounded-full *:data-[slot=progress-indicator]:bg-(--bar)"
          style={{ "--bar": "var(--foreground)" } as React.CSSProperties}
        />
        <p className="truncate text-footnote text-muted-foreground tabular-nums">
          {formatRupiah(goal.saved)} dari {formatRupiah(goal.targetAmount)} · {status}
        </p>
      </div>
    </ListItem>
  )
}

async function DebtsTab({ userId }: { userId: string }) {
  const debts = await getDebts(userId)
  const open = debts.filter((d) => !d.settled)
  const settled = debts.filter((d) => d.settled)
  const payable = open.filter((d) => d.kind === "payable")
  const receivable = open.filter((d) => d.kind === "receivable")
  const sum = (list: DebtRow[]) => list.reduce((a, d) => a + d.remaining, 0)

  return (
    <>
      {debts.length > 0 && (
        <CashCard className="grid grid-cols-2 gap-3">
          <CashHeadline
            label="Utang saya"
            value={sum(payable)}
            caption={`${payable.length} belum lunas`}
          />
          <CashHeadline
            label="Piutang"
            value={sum(receivable)}
            caption={`${receivable.length} belum lunas`}
            className="border-l-[0.5px] border-white/15 pl-3"
          />
        </CashCard>
      )}

      {debts.length === 0 && (
        <EmptyState
          title="Belum ada utang atau piutang"
          description="Catat uang yang kamu pinjam atau pinjamkan, lalu tandai pembayarannya sampai lunas."
        />
      )}

      {payable.length > 0 && (
        <Section title="Utang saya">
          <List>
            {payable.map((d) => (
              <DebtRowItem key={d.id} debt={d} />
            ))}
          </List>
        </Section>
      )}

      {receivable.length > 0 && (
        <Section title="Piutang">
          <List>
            {receivable.map((d) => (
              <DebtRowItem key={d.id} debt={d} />
            ))}
          </List>
        </Section>
      )}

      <DebtDrawer today={todayISO()} />

      {settled.length > 0 && (
        <Section title="Lunas">
          <List>
            {settled.map((d) => (
              <DebtRowItem key={d.id} debt={d} />
            ))}
          </List>
        </Section>
      )}
    </>
  )
}

function DebtRowItem({ debt }: { debt: DebtRow }) {
  const pct = debt.amount ? (debt.paid / debt.amount) * 100 : 0
  const status = dueStatus(debt.dueDate, debt.settled)

  return (
    <ListItem href={`/utang/${debt.id}`} contentClassName="py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-body">{debtTitle(debt.kind, debt.person)}</p>
          <p className="shrink-0 text-subhead font-semibold tabular-nums">
            {formatRupiah(debt.settled ? debt.amount : debt.remaining)}
          </p>
        </div>
        {!debt.settled && (
          <Progress
            value={Math.min(pct, 100)}
            className="my-2 h-1.5 *:data-[slot=progress-indicator]:rounded-full *:data-[slot=progress-indicator]:bg-(--bar)"
            style={{ "--bar": "var(--foreground)" } as React.CSSProperties}
          />
        )}
        <p
          className={cn(
            "truncate text-footnote tabular-nums",
            status.overdue ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {debt.settled
            ? "Lunas"
            : `Sisa dari ${formatRupiah(debt.amount)} · ${status.label}`}
        </p>
      </div>
    </ListItem>
  )
}
