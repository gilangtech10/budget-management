"use client"

import { useState } from "react"
import { ArrowLeftRight } from "lucide-react"
import { cn } from "@/lib/utils"

import { deleteRecurring, updateRecurring } from "@/actions/recurring"
import { CategoryIcon } from "@/components/app/category-icon"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { MoneyInput } from "@/components/app/money-input"
import { Section } from "@/components/app/section"
import { Input } from "@/components/ui/input"
import { useFormAction } from "@/hooks/use-form-action"
import { formatDate } from "@/lib/date"
import { frequencyLabel } from "@/lib/recurrence"
import type { RecurringRow } from "@/server/queries"

function titleOf(r: RecurringRow) {
  return r.type === "transfer" ? "Transfer" : (r.categoryName ?? "Tanpa kategori")
}

export function RecurringManager({ items }: { items: RecurringRow[] }) {
  const [editing, setEditing] = useState<RecurringRow | null>(null)
  const [open, setOpen] = useState(false)

  return (
    <>
      <Section
        title="Aktif"
        footer="Transaksi dicatat otomatis saat jatuh tempo. Ketuk untuk mengubah nominal atau menghentikan."
      >
        <List className="rounded-3xl">
          {items.map((r) => {
            const isTransfer = r.type === "transfer"
            const detail = isTransfer ? `${r.walletName} → ${r.toWalletName}` : r.walletName
            return (
              <ListItem
                key={r.id}
                onClick={() => {
                  setEditing(r)
                  setOpen(true)
                }}
                chevron={false}
                leading={
                  <CategoryIcon
                    icon={isTransfer ? ArrowLeftRight : (r.categoryIcon ?? "ellipsis")}
                    color={isTransfer ? "#8e8e93" : (r.categoryColor ?? "#8e8e93")}
                    className="rounded-full"
                  />
                }
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-callout font-semibold">
                    {r.note || titleOf(r)}
                  </p>
                  <p className="truncate text-footnote text-muted-foreground">
                    {frequencyLabel(r.frequency)} · {detail}
                  </p>
                  <p className="truncate text-footnote text-muted-foreground">
                    Berikutnya {formatDate(r.nextDate)}
                  </p>
                </div>
                <Money
                  value={r.type === "expense" ? -r.amount : r.amount}
                  sign={r.type === "income"}
                  className={cn(
                    "shrink-0 text-callout font-semibold",
                    r.type === "income" && "text-income"
                  )}
                />
              </ListItem>
            )
          })}
        </List>
      </Section>

      <FormDrawer open={open} onOpenChange={setOpen} title="Transaksi Berulang">
        {editing && (
          <RecurringForm key={editing.id} item={editing} onDone={() => setOpen(false)} />
        )}
      </FormDrawer>
    </>
  )
}

function RecurringForm({ item, onDone }: { item: RecurringRow; onDone: () => void }) {
  const action = updateRecurring.bind(null, item.id)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <FormRow label="Kategori">
            <span className="truncate text-body text-muted-foreground">{titleOf(item)}</span>
          </FormRow>
          <FormRow label="Ulangi">
            <span className="text-body text-muted-foreground">
              {frequencyLabel(item.frequency)}
            </span>
          </FormRow>
          <FormRow label="Berikutnya">
            <span className="text-body text-muted-foreground tabular-nums">
              {formatDate(item.nextDate)}
            </span>
          </FormRow>
        </List>
      </div>

      <div>
        <List>
          <FormRow label="Nominal" invalid={!!errors.amount}>
            <MoneyInput
              name="amount"
              defaultValue={item.amount}
              invalid={!!errors.amount}
              aria-label="Nominal"
            />
          </FormRow>
          <FormRow label="Catatan" htmlFor="recurring-note" invalid={!!errors.note}>
            <Input
              id="recurring-note"
              name="note"
              variant="plain"
              placeholder="Opsional"
              maxLength={200}
              defaultValue={item.note ?? ""}
              className="text-right"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.amount} />
        <FieldMessage errors={errors.note} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Perubahan berlaku untuk transaksi berikutnya. Transaksi yang sudah tercatat tidak berubah.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        <ConfirmDelete
          title="Hentikan pengulangan?"
          description="Tidak ada lagi transaksi yang dibuat otomatis. Transaksi yang sudah tercatat tetap ada."
          onDelete={() => deleteRecurring(item.id)}
          onDone={onDone}
          label="Hentikan Pengulangan"
        />
      </div>
    </form>
  )
}
