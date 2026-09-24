"use client"

import { useState } from "react"

import { deleteBudget, saveBudget } from "@/actions/budgets"
import { BudgetProgress, budgetStatus } from "@/components/app/budget-progress"
import { CashCard, CashHeadline, CashProgress } from "@/components/app/cash-card"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { Section } from "@/components/app/section"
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
import { formatRupiah } from "@/lib/format"
import type { BudgetRow } from "@/server/queries"

export function BudgetSection({
  budgets,
  expenseCategories,
  monthSwitcher,
}: {
  budgets: BudgetRow[]
  expenseCategories: Category[]
  /** Pemilih bulan yang ditampilkan di baris atas kartu. */
  monthSwitcher: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetRow | null>(null)

  const totalBudget = budgets.reduce((a, b) => a + b.amount, 0)
  const totalSpent = budgets.reduce((a, b) => a + b.spent, 0)
  const overall = budgetStatus(totalSpent, totalBudget)
  const usedIds = new Set(budgets.map((b) => b.categoryId))
  const available = expenseCategories.filter(
    (c) => !usedIds.has(c.id) || c.id === editing?.categoryId
  )
  const allUsed = expenseCategories.every((c) => usedIds.has(c.id))

  function openDrawer(budget: BudgetRow | null) {
    setEditing(budget)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <CashCard className="pt-3">
        {monthSwitcher}
        <div className="mt-3 border-t-[0.5px] border-white/15 pt-3">
          {budgets.length ? (
            <>
              <CashHeadline label="Sisa anggaran" value={totalBudget - totalSpent} />
              <CashProgress
                value={overall.pct}
                over={overall.tone === "over"}
                className="mt-4"
              />
              <div className="mt-2 flex justify-between text-caption-1 text-white/60 tabular-nums">
                <span>Terpakai {formatRupiah(totalSpent)}</span>
                <span>dari {formatRupiah(totalBudget)}</span>
              </div>
            </>
          ) : (
            <div className="py-2">
              <p className="text-body font-semibold">Belum ada anggaran</p>
              <p className="mt-0.5 text-footnote text-white/60">
                Tetapkan batas pengeluaran bulanan untuk setiap kategori.
              </p>
            </div>
          )}
        </div>
      </CashCard>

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

      <Button variant="outline" size="lg" onClick={() => openDrawer(null)} disabled={allUsed}>
        + Tambah Anggaran
      </Button>

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Anggaran" : "Anggaran Baru"}
        description="Batas pengeluaran ini berlaku setiap bulan."
      >
        <BudgetForm
          key={editing?.id ?? "new"}
          budget={editing}
          categories={available}
          onDone={() => setOpen(false)}
        />
      </FormDrawer>
    </div>
  )
}

function BudgetForm({
  budget,
  categories,
  onDone,
}: {
  budget: BudgetRow | null
  categories: Category[]
  onDone: () => void
}) {
  const { state, pending, onSubmit } = useFormAction(saveBudget, {
    onSuccess: onDone,
  })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <FormRow label="Kategori" invalid={!!errors.categoryId}>
            {budget ? (
              <>
                <input type="hidden" name="categoryId" value={budget.categoryId} />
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
              defaultValue={budget?.amount}
              invalid={!!errors.amount}
              aria-label="Batas per bulan"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.categoryId} />
        <FieldMessage errors={errors.amount} />
      </div>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {budget && (
          <ConfirmDelete
            title="Hapus anggaran?"
            description={`Anggaran untuk kategori ${budget.name} akan dihapus.`}
            onDelete={() => deleteBudget(budget.id)}
            onDone={onDone}
            label="Hapus Anggaran"
          />
        )}
      </div>
    </form>
  )
}
