"use client"

import { useState } from "react"

import { addDebtPayment, deleteDebt, saveDebt } from "@/actions/debts"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { DateInput } from "@/components/app/date-input"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { SegmentedControl } from "@/components/app/segmented-control"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { DebtKind } from "@/db/schema"
import { useFormAction } from "@/hooks/use-form-action"
import { DEBT_KINDS } from "@/lib/debt"
import type { DebtRow } from "@/server/queries"

type DebtInput = Pick<
  DebtRow,
  "id" | "kind" | "person" | "amount" | "date" | "dueDate" | "note"
>

/** Tombol + sheet untuk mencatat atau mengedit utang/piutang. */
export function DebtDrawer({ debt, today }: { debt?: DebtInput; today: string }) {
  const [open, setOpen] = useState(false)

  return (
    <FormDrawer
      open={open}
      onOpenChange={setOpen}
      title={debt ? "Edit Catatan" : "Catat Utang/Piutang"}
      trigger={
        debt ? (
          <Button variant="outline" size="sm">
            Edit
          </Button>
        ) : (
          <Button variant="outline" size="lg">
            + Catat Utang/Piutang
          </Button>
        )
      }
    >
      <DebtForm debt={debt} today={today} onDone={() => setOpen(false)} />
    </FormDrawer>
  )
}

function DebtForm({
  debt,
  today,
  onDone,
}: {
  debt?: DebtInput
  today: string
  onDone: () => void
}) {
  const action = saveDebt.bind(null, debt?.id ?? null)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}
  const [kind, setKind] = useState<DebtKind>(debt?.kind ?? "payable")

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="kind" value={kind} />

      <div>
        <SegmentedControl
          label="Jenis"
          items={DEBT_KINDS}
          value={kind}
          onValueChange={setKind}
        />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          {DEBT_KINDS.find((k) => k.value === kind)?.hint}
        </p>
      </div>

      <div>
        <List>
          <FormRow label="Nama" htmlFor="debt-person" invalid={!!errors.person}>
            <Input
              id="debt-person"
              name="person"
              variant="plain"
              placeholder={kind === "payable" ? "Pemberi pinjaman" : "Peminjam"}
              defaultValue={debt?.person}
              maxLength={60}
              aria-invalid={!!errors.person}
              className="text-right"
            />
          </FormRow>
          <FormRow label="Nominal" invalid={!!errors.amount}>
            <MoneyInput
              name="amount"
              defaultValue={debt?.amount}
              invalid={!!errors.amount}
              aria-label="Nominal"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.person} />
        <FieldMessage errors={errors.amount} />
      </div>

      <div>
        <List>
          <FormRow label="Tanggal" htmlFor="debt-date" invalid={!!errors.date}>
            <DateInput id="debt-date" name="date" defaultValue={debt?.date ?? today} />
          </FormRow>
          <FormRow label="Jatuh tempo" htmlFor="debt-due" invalid={!!errors.dueDate}>
            <DateInput
              id="debt-due"
              name="dueDate"
              defaultValue={debt?.dueDate ?? ""}
              placeholder="Tidak ada"
            />
          </FormRow>
          <FormRow label="Catatan" htmlFor="debt-note" invalid={!!errors.note}>
            <Input
              id="debt-note"
              name="note"
              variant="plain"
              placeholder="Opsional"
              maxLength={200}
              defaultValue={debt?.note ?? ""}
              className="text-right"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.date} />
        <FieldMessage errors={errors.dueDate} />
        <FieldMessage errors={errors.note} />
      </div>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {debt && (
          <ConfirmDelete
            title="Hapus catatan?"
            description="Catatan beserta seluruh riwayat pembayarannya akan dihapus permanen."
            onDelete={() => deleteDebt(debt.id)}
            label="Hapus Catatan"
          />
        )}
      </div>
    </form>
  )
}

/** Tombol "Catat Pembayaran" di halaman detail; nominal awal = sisa. */
export function DebtPaymentAction({
  debtId,
  remaining,
  today,
}: {
  debtId: string
  remaining: number
  today: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <FormDrawer
      open={open}
      onOpenChange={setOpen}
      title="Catat Pembayaran"
      trigger={
        <Button size="lg" disabled={remaining <= 0}>
          {remaining > 0 ? "Catat Pembayaran" : "Sudah Lunas"}
        </Button>
      }
    >
      <PaymentForm
        debtId={debtId}
        remaining={remaining}
        today={today}
        onDone={() => setOpen(false)}
      />
    </FormDrawer>
  )
}

function PaymentForm({
  debtId,
  remaining,
  today,
  onDone,
}: {
  debtId: string
  remaining: number
  today: string
  onDone: () => void
}) {
  const action = addDebtPayment.bind(null, debtId)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="py-6 text-center">
        <MoneyInput
          name="amount"
          variant="hero"
          defaultValue={remaining}
          autoFocus
          aria-label="Nominal pembayaran"
          invalid={!!errors.amount}
        />
        <FieldMessage errors={errors.amount} />
        <p className="pt-1.5 text-footnote text-muted-foreground">
          Isi sebagian untuk mencicil, atau biarkan untuk melunasi.
        </p>
      </div>
      <div>
        <List>
          <FormRow label="Tanggal" htmlFor="payment-date" invalid={!!errors.date}>
            <DateInput id="payment-date" name="date" defaultValue={today} />
          </FormRow>
          <FormRow label="Catatan" htmlFor="payment-note">
            <Input
              id="payment-note"
              name="note"
              variant="plain"
              placeholder="Opsional"
              maxLength={120}
              className="text-right"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.date} />
      </div>
      <SubmitButton pending={pending}>Simpan</SubmitButton>
    </form>
  )
}
