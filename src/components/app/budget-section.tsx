"use client"

import { useState } from "react"

import { deleteBudget, saveBudget } from "@/actions/budgets"
import { BudgetProgress, budgetStatus } from "@/components/app/budget-progress"
import { CashCard, CashHeadline, CashProgress } from "@/components/app/cash-card"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { FieldMessage, FormRow, SubmitButton, Switch } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { Section } from "@/components/app/section"
import { SegmentedControl } from "@/components/app/segmented-control"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Category } from "@/db/schema"
import { useFormAction } from "@/hooks/use-form-action"
import { TOTAL_BUDGET } from "@/lib/budget"
import { formatRupiah } from "@/lib/format"
import type { BudgetRow } from "@/server/queries"

export function BudgetSection({
  month,
  monthLabel,
  total,
  budgets,
  expenseCategories,
  monthSwitcher,
}: {
  /** Bulan yang sedang dibuka, "YYYY-MM". */
  month: string
  /** Nama bulan untuk pilihan "Hanya …", mis. "September". */
  monthLabel: string
  /** Anggaran total (semua pengeluaran), bila ada. */
  total: BudgetRow | null
  budgets: BudgetRow[]
  expenseCategories: Category[]
  /** Pemilih bulan yang ditampilkan di baris atas kartu. */
  monthSwitcher: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetRow | null>(null)

  // Tanpa anggaran total, kartu menjumlahkan anggaran per kategori.
  const cardAmount = total?.amount ?? budgets.reduce((a, b) => a + b.amount, 0)
  const cardSpent = total?.spent ?? budgets.reduce((a, b) => a + b.spent, 0)
  const overall = budgetStatus(cardSpent, cardAmount)
  const hasAny = Boolean(total || budgets.length)

  const usedIds = new Set(budgets.map((b) => b.categoryId))
  const available = expenseCategories.filter((c) => !usedIds.has(c.id))
  const canAdd = !total || available.length > 0

  function openDrawer(budget: BudgetRow | null) {
    setEditing(budget)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <CashCard className="pt-3">
        {monthSwitcher}
        <div className="mt-3 border-t-[0.5px] border-white/15 pt-3">
          {hasAny ? (
            <>
              <CashHeadline label="Sisa anggaran" value={cardAmount - cardSpent} />
              <CashProgress
                value={overall.pct}
                over={overall.tone === "over"}
                className="mt-4"
              />
              <div className="mt-2 flex justify-between text-caption-1 text-white/60 tabular-nums">
                <span>Terpakai {formatRupiah(cardSpent)}</span>
                <span>dari {formatRupiah(cardAmount)}</span>
              </div>
            </>
          ) : (
            <div className="py-2">
              <p className="text-body font-semibold">Belum ada anggaran</p>
              <p className="mt-0.5 text-footnote text-white/60">
                Tetapkan batas pengeluaran bulanan, total atau per kategori.
              </p>
            </div>
          )}
        </div>
      </CashCard>

      {total && (
        <Section title="Total bulanan">
          <List>
            <ListItem onClick={() => openDrawer(total)} chevron={false}>
              <BudgetProgress budget={total} />
            </ListItem>
          </List>
        </Section>
      )}

      {budgets.length > 0 && (
        <Section title="Per kategori" footer="Ketuk anggaran untuk mengubah atau menghapus.">
          <List>
            {budgets.map((b) => (
              <ListItem key={b.id} onClick={() => openDrawer(b)} chevron={false}>
                <BudgetProgress budget={b} />
              </ListItem>
            ))}
          </List>
        </Section>
      )}

      <Button variant="outline" size="lg" onClick={() => openDrawer(null)} disabled={!canAdd}>
        + Tambah Anggaran
      </Button>

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Anggaran" : "Anggaran Baru"}
      >
        <BudgetForm
          key={editing?.id ?? "new"}
          budget={editing}
          month={month}
          monthLabel={monthLabel}
          categories={available}
          allowTotal={!total}
          onDone={() => setOpen(false)}
        />
      </FormDrawer>
    </div>
  )
}

function BudgetForm({
  budget,
  month,
  monthLabel,
  categories,
  allowTotal,
  onDone,
}: {
  budget: BudgetRow | null
  month: string
  monthLabel: string
  categories: Category[]
  allowTotal: boolean
  onDone: () => void
}) {
  const { state, pending, onSubmit } = useFormAction(saveBudget, {
    onSuccess: onDone,
  })
  const errors = state.fieldErrors ?? {}
  const [scope, setScope] = useState<"all" | "month">(
    budget?.isMonthOnly ? "month" : "all"
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="scope" value={scope} />

      <div>
        <List>
          <FormRow label="Kategori" invalid={!!errors.categoryId}>
            {budget ? (
              <>
                <input
                  type="hidden"
                  name="categoryId"
                  value={budget.categoryId ?? TOTAL_BUDGET}
                />
                <span className="truncate text-body text-muted-foreground">
                  {budget.name}
                </span>
              </>
            ) : (
              <Select name="categoryId">
                <SelectTrigger
                  className="h-11 w-full justify-end gap-1 border-0 bg-transparent px-0 text-body text-muted-foreground shadow-none focus-visible:ring-0 dark:bg-transparent"
                  aria-invalid={!!errors.categoryId}
                >
                  <SelectValue placeholder="Pilih" />
                </SelectTrigger>
                <SelectContent position="popper" align="end" className="rounded-2xl">
                  {allowTotal && (
                    <SelectItem value={TOTAL_BUDGET} className="py-2 text-body">
                      Semua pengeluaran (total)
                    </SelectItem>
                  )}
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="py-2 text-body">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormRow>
          <FormRow label="Batas per bulan" invalid={!!errors.amount}>
            <MoneyInput
              name="amount"
              defaultValue={budget?.baseAmount}
              invalid={!!errors.amount}
              aria-label="Batas per bulan"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.categoryId} />
        <FieldMessage errors={errors.amount} />
      </div>

      <Section
        title="Berlaku"
        footer={
          scope === "all"
            ? "Batas ini dipakai setiap bulan."
            : `Hanya mengubah anggaran ${monthLabel}; bulan lain tetap.`
        }
      >
        <SegmentedControl
          label="Berlaku untuk"
          items={[
            { value: "all", label: "Setiap bulan" },
            { value: "month", label: `Hanya ${monthLabel}` },
          ]}
          value={scope}
          onValueChange={setScope}
        />
      </Section>

      <Section footer="Sisa anggaran yang tidak terpakai ditambahkan ke bulan berikutnya.">
        <List>
          <FormRow label="Bawa sisa ke bulan depan" htmlFor="rollover">
            <Switch id="rollover" name="rollover" defaultChecked={budget?.rollover} />
          </FormRow>
        </List>
      </Section>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {budget && (
          <ConfirmDelete
            title={budget.isMonthOnly ? "Hapus anggaran bulan ini?" : "Hapus anggaran?"}
            description={
              budget.isMonthOnly
                ? budget.hasEveryMonth
                  ? `Bulan ini kembali memakai anggaran setiap bulan untuk ${budget.name}.`
                  : `Anggaran ${budget.name} khusus ${monthLabel} akan dihapus.`
                : `Anggaran setiap bulan untuk ${budget.name} akan dihapus.`
            }
            onDelete={() => deleteBudget(budget.id)}
            onDone={onDone}
            label={budget.isMonthOnly ? "Hapus Anggaran Bulan Ini" : "Hapus Anggaran"}
          />
        )}
      </div>
    </form>
  )
}
