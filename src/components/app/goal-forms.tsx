"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

import { addGoalEntry, deleteGoal, saveGoal } from "@/actions/goals"
import { CategoryIcon } from "@/components/app/category-icon"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { DateInput } from "@/components/app/date-input"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { IconPicker } from "@/components/app/pickers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useFormAction } from "@/hooks/use-form-action"
import type { GoalRow } from "@/server/queries"

type GoalInput = Pick<
  GoalRow,
  "id" | "name" | "targetAmount" | "deadline" | "icon" | "color"
>

/** Tombol + sheet untuk membuat atau mengedit target tabungan. */
export function GoalDrawer({ goal }: { goal?: GoalInput }) {
  const [open, setOpen] = useState(false)

  const drawer = (
    <FormDrawer
      open={open}
      onOpenChange={setOpen}
      title={goal ? "Edit Target" : "Target Baru"}
      trigger={
        goal ? (
          <Button variant="outline" size="sm">
            Edit
          </Button>
        ) : (
          <Button variant="outline" size="lg">
            + Tambah Target Tabungan
          </Button>
        )
      }
    >
      <GoalForm goal={goal} onDone={() => setOpen(false)} />
    </FormDrawer>
  )

  return drawer
}

function GoalForm({ goal, onDone }: { goal?: GoalInput; onDone: () => void }) {
  const action = saveGoal.bind(null, goal?.id ?? null)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}
  const [icon, setIcon] = useState(goal?.icon ?? "target")

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {/* Warna tidak lagi ditampilkan (tema monokrom), tapi tetap wajib di server. */}
      <input type="hidden" name="color" value={goal?.color ?? "#1c1c1e"} />
      <div>
        <List className="flex flex-col items-center gap-4 p-5">
          <CategoryIcon
            icon={icon}
            color={goal?.color ?? "#1c1c1e"}
            size="lg"
            className="size-20 rounded-[1.4rem] [&_svg]:size-10"
          />
          <Input
            id="goal-name"
            name="name"
            aria-label="Nama target"
            placeholder="mis. Dana darurat"
            defaultValue={goal?.name}
            maxLength={60}
            aria-invalid={!!errors.name}
            className="text-center text-title-3 font-semibold"
          />
        </List>
        <FieldMessage errors={errors.name} />
      </div>

      <div>
        <List>
          <FormRow label="Target" invalid={!!errors.targetAmount}>
            <MoneyInput
              name="targetAmount"
              defaultValue={goal?.targetAmount}
              invalid={!!errors.targetAmount}
              aria-label="Jumlah target"
            />
          </FormRow>
          <FormRow label="Tenggat" htmlFor="goal-deadline" invalid={!!errors.deadline}>
            <DateInput
              id="goal-deadline"
              name="deadline"
              defaultValue={goal?.deadline ?? ""}
              placeholder="Tanpa tenggat"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.targetAmount} />
        <FieldMessage errors={errors.deadline} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Tenggat bersifat opsional.
        </p>
      </div>

      <List>
        <IconPicker name="icon" value={icon} onChange={setIcon} />
      </List>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {goal && (
          <ConfirmDelete
            title="Hapus target?"
            description="Target beserta seluruh riwayat setorannya akan dihapus permanen."
            onDelete={() => deleteGoal(goal.id)}
            label="Hapus Target"
          />
        )}
      </div>
    </form>
  )
}

/** Tombol "Tambah Dana" & "Tarik Dana" pada halaman detail target. */
export function GoalEntryActions({
  goalId,
  today,
  saved,
}: {
  goalId: string
  today: string
  saved: number
}) {
  const [direction, setDirection] = useState<"deposit" | "withdraw" | null>(null)

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" onClick={() => setDirection("deposit")}>
          Tambah Dana
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => setDirection("withdraw")}
          disabled={saved <= 0}
        >
          Tarik Dana
        </Button>
      </div>
      <FormDrawer
        open={direction !== null}
        onOpenChange={(o) => !o && setDirection(null)}
        title={direction === "withdraw" ? "Tarik Dana" : "Tambah Dana"}
      >
        {direction && (
          <EntryForm
            goalId={goalId}
            direction={direction}
            today={today}
            onDone={() => setDirection(null)}
          />
        )}
      </FormDrawer>
    </>
  )
}

function EntryForm({
  goalId,
  direction,
  today,
  onDone,
}: {
  goalId: string
  direction: "deposit" | "withdraw"
  today: string
  onDone: () => void
}) {
  const action = addGoalEntry.bind(null, goalId)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="direction" value={direction} />
      <div
        className={cn(
          "py-6 text-center",
          direction === "deposit" ? "text-income" : "text-expense"
        )}
      >
        <MoneyInput name="amount" variant="hero" autoFocus aria-label="Nominal" />
        <FieldMessage errors={errors.amount} />
      </div>
      <div>
        <List>
          <FormRow label="Tanggal" htmlFor="entry-date" invalid={!!errors.date}>
            <DateInput id="entry-date" name="date" defaultValue={today} />
          </FormRow>
          <FormRow label="Catatan" htmlFor="entry-note">
            <Input
              id="entry-note"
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
