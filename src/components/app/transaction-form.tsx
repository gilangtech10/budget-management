"use client"

import Link from "next/link"
import { useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/actions/transactions"
import { CategoryIcon } from "@/components/app/category-icon"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { DateInput } from "@/components/app/date-input"
import { FieldMessage, FormRow } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { PageHeader } from "@/components/app/page-header"
import { SegmentedControl } from "@/components/app/segmented-control"
import { WalletAvatar } from "@/components/app/wallet-avatar"
import { Input } from "@/components/ui/input"
import type { Category, RecurringFrequency, TransactionType } from "@/db/schema"
import { useFormAction } from "@/hooks/use-form-action"
import { formatRupiah } from "@/lib/format"
import { FREQUENCIES, frequencyLabel } from "@/lib/recurrence"
import type { TransactionRow, WalletWithBalance } from "@/server/queries"

const FORM_ID = "transaction-form"

const TYPE_ITEMS: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "transfer", label: "Transfer" },
]

type Picker = "category" | "wallet" | "toWallet" | "repeat" | null
type Repeat = RecurringFrequency | "none"

export function TransactionForm({
  transaction,
  defaultType = "expense",
  categories,
  wallets,
  today,
}: {
  transaction?: TransactionRow
  defaultType?: TransactionType
  categories: Category[]
  wallets: WalletWithBalance[]
  today: string
}) {
  const isEdit = Boolean(transaction)
  const action = transaction
    ? updateTransaction.bind(null, transaction.id)
    : createTransaction
  const { state, pending, onSubmit } = useFormAction(action)
  const errors = state.fieldErrors ?? {}

  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? defaultType
  )
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "")
  const [walletId, setWalletId] = useState(
    transaction?.walletId ?? wallets[0]?.id ?? ""
  )
  const [toWalletId, setToWalletId] = useState(
    transaction?.toWalletId ?? wallets.find((w) => w.id !== walletId)?.id ?? ""
  )
  const [picker, setPicker] = useState<Picker>(null)
  const [repeat, setRepeat] = useState<Repeat>("none")

  const isTransfer = type === "transfer"
  const visibleCategories = categories.filter((c) => c.type === type)
  const category = categories.find((c) => c.id === categoryId)
  const wallet = wallets.find((w) => w.id === walletId)
  const toWallet = wallets.find((w) => w.id === toWalletId)

  function changeType(next: TransactionType) {
    setType(next)
    // Kategori pemasukan & pengeluaran berbeda, jadi reset pilihan.
    if (!categories.some((c) => c.id === categoryId && c.type === next)) {
      setCategoryId("")
    }
  }

  return (
    <>
      {/* Pola form iOS (Kalender/Kontak): "Batal" di kiri, "Simpan" di kanan. */}
      <PageHeader
        title={isEdit ? "Edit Transaksi" : "Transaksi Baru"}
        leading={
          <Link href={isEdit ? "/transaksi" : "/"} className="tap text-body text-primary">
            Batal
          </Link>
        }
        action={
          <button
            type="submit"
            form={FORM_ID}
            disabled={pending}
            className="tap flex h-11 items-center text-body font-semibold text-primary disabled:opacity-40"
          >
            {pending ? <Loader2 className="size-5 animate-spin" /> : "Simpan"}
          </button>
        }
      />

      <form
        id={FORM_ID}
        onSubmit={onSubmit}
        noValidate
        className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-12"
      >
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="categoryId" value={isTransfer ? "" : categoryId} />
        <input type="hidden" name="walletId" value={walletId} />
        <input type="hidden" name="toWalletId" value={isTransfer ? toWalletId : ""} />
        {!isEdit && <input type="hidden" name="repeat" value={repeat} />}

        <SegmentedControl
          label="Jenis transaksi"
          items={TYPE_ITEMS}
          value={type}
          onValueChange={changeType}
        />

        <div>
          <label className="flex flex-col gap-1 rounded-2xl bg-card px-4 pt-3 pb-3.5">
            <span className="text-footnote text-muted-foreground">Nominal</span>
            <MoneyInput
              name="amount"
              variant="large"
              defaultValue={transaction?.amount}
              autoFocus={!isEdit}
              invalid={!!errors.amount}
              aria-label="Nominal"
              className={cn(
                type === "income" && "text-income",
                type === "transfer" && "text-primary"
              )}
            />
          </label>
          <FieldMessage errors={errors.amount} />
        </div>

        <div>
          <List>
            {!isTransfer && (
              <PickerRow
                label="Kategori"
                invalid={!!errors.categoryId}
                onClick={() => setPicker("category")}
                value={
                  category && (
                    <>
                      <CategoryIcon icon={category.icon} color={category.color} size="sm" />
                      <span className="truncate">{category.name}</span>
                    </>
                  )
                }
              />
            )}
            <PickerRow
              label={isTransfer ? "Dari" : "Dompet"}
              invalid={!!errors.walletId}
              onClick={() => setPicker("wallet")}
              value={
                wallet && (
                  <>
                    <WalletAvatar name={wallet.name} logo={wallet.logo} size="sm" />
                    <span className="truncate">{wallet.name}</span>
                  </>
                )
              }
            />
            {isTransfer && (
              <PickerRow
                label="Ke"
                invalid={!!errors.toWalletId}
                onClick={() => setPicker("toWallet")}
                value={
                  toWallet && (
                    <>
                      <WalletAvatar name={toWallet.name} logo={toWallet.logo} size="sm" />
                      <span className="truncate">{toWallet.name}</span>
                    </>
                  )
                }
              />
            )}
          </List>
          <FieldMessage errors={errors.categoryId} />
          <FieldMessage errors={errors.walletId} />
          <FieldMessage errors={errors.toWalletId} />
          {isTransfer && wallets.length < 2 && (
            <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
              Butuh minimal 2 dompet.{" "}
              <Link href="/dompet?baru=1" className="text-primary">
                Tambah dompet
              </Link>
            </p>
          )}
        </div>

        <div>
          <List>
            <FormRow label="Tanggal" htmlFor="date" invalid={!!errors.date}>
              <DateInput
                id="date"
                name="date"
                defaultValue={transaction?.date ?? today}
                aria-invalid={!!errors.date}
              />
            </FormRow>
            <FormRow label="Catatan" htmlFor="note" invalid={!!errors.note}>
              <Input
                id="note"
                name="note"
                variant="plain"
                placeholder="Opsional"
                maxLength={200}
                defaultValue={transaction?.note ?? ""}
                className="text-right"
              />
            </FormRow>
            {!isEdit && (
              <PickerRow
                label="Ulangi"
                onClick={() => setPicker("repeat")}
                value={repeat === "none" ? "Tidak" : frequencyLabel(repeat)}
              />
            )}
          </List>
          <FieldMessage errors={errors.date} />
          <FieldMessage errors={errors.note} />
          {repeat !== "none" && (
            <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
              Transaksi berikutnya dicatat otomatis. Kelola di Profil › Transaksi Berulang.
            </p>
          )}
          {transaction?.recurringId && (
            <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
              Dibuat dari transaksi berulang. Perubahan hanya untuk transaksi ini.{" "}
              <Link href="/berulang" className="text-primary">
                Kelola pengulangan
              </Link>
            </p>
          )}
        </div>

        {transaction && (
          <ConfirmDelete
            title="Hapus transaksi?"
            description="Transaksi ini akan dihapus permanen dan saldo dompet akan disesuaikan."
            onDelete={() => deleteTransaction(transaction.id)}
            label="Hapus Transaksi"
          />
        )}
      </form>

      {/* Sheet pemilih kategori */}
      <FormDrawer
        open={picker === "category"}
        onOpenChange={(o) => !o && setPicker(null)}
        title="Kategori"
      >
        <div className="flex flex-col gap-6">
          <List>
            {visibleCategories.map((c) => (
              <OptionRow
                key={c.id}
                selected={c.id === categoryId}
                onSelect={() => {
                  setCategoryId(c.id)
                  setPicker(null)
                }}
                leading={<CategoryIcon icon={c.icon} color={c.color} size="sm" />}
                title={c.name}
              />
            ))}
          </List>
          <List>
            <ListItem href="/kategori" title="Kelola Kategori" chevron={false} />
          </List>
        </div>
      </FormDrawer>

      {/* Sheet pemilih pengulangan */}
      <FormDrawer
        open={picker === "repeat"}
        onOpenChange={(o) => !o && setPicker(null)}
        title="Ulangi"
      >
        <List>
          {[{ value: "none" as const, label: "Tidak" }, ...FREQUENCIES].map((f) => (
            <OptionRow
              key={f.value}
              selected={repeat === f.value}
              onSelect={() => {
                setRepeat(f.value)
                setPicker(null)
              }}
              title={f.label}
            />
          ))}
        </List>
      </FormDrawer>

      {/* Sheet pemilih dompet (asal / tujuan) */}
      <FormDrawer
        open={picker === "wallet" || picker === "toWallet"}
        onOpenChange={(o) => !o && setPicker(null)}
        title={picker === "toWallet" ? "Ke Dompet" : isTransfer ? "Dari Dompet" : "Dompet"}
      >
        <List>
          {wallets.map((w) => {
            const isTo = picker === "toWallet"
            const selected = w.id === (isTo ? toWalletId : walletId)
            const disabled = isTo && w.id === walletId
            return (
              <OptionRow
                key={w.id}
                selected={selected}
                disabled={disabled}
                onSelect={() => {
                  if (isTo) {
                    setToWalletId(w.id)
                  } else {
                    setWalletId(w.id)
                    if (w.id === toWalletId) setToWalletId("")
                  }
                  setPicker(null)
                }}
                leading={<WalletAvatar name={w.name} logo={w.logo} />}
                title={w.name}
                subtitle={formatRupiah(w.balance)}
              />
            )
          })}
        </List>
      </FormDrawer>
    </>
  )
}

/** Baris yang membuka pemilih: label di kiri, nilai terpilih + › di kanan. */
function PickerRow({
  label,
  value,
  invalid,
  onClick,
}: {
  label: string
  value: React.ReactNode
  invalid?: boolean
  onClick: () => void
}) {
  return (
    <ListItem onClick={onClick} chevron>
      <span className={cn("shrink-0 text-body", invalid && "text-destructive")}>
        {label}
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-2 text-body text-muted-foreground">
        {value ?? "Pilih"}
      </span>
    </ListItem>
  )
}

/** Opsi dalam sheet pemilih, dengan tanda centang biru seperti di iOS. */
function OptionRow({
  selected,
  disabled,
  onSelect,
  leading,
  title,
  subtitle,
}: {
  selected: boolean
  disabled?: boolean
  onSelect: () => void
  leading?: React.ReactNode
  title: string
  subtitle?: string
}) {
  return (
    <ListItem
      onClick={onSelect}
      disabled={disabled}
      role="radio"
      aria-checked={selected}
      chevron={false}
      leading={leading}
      className="disabled:opacity-35"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-body">{title}</p>
        {subtitle && (
          <p className="truncate text-subhead text-muted-foreground tabular-nums">
            {subtitle}
          </p>
        )}
      </div>
      {selected && <Check className="size-5 shrink-0 text-primary" strokeWidth={2.5} />}
    </ListItem>
  )
}
