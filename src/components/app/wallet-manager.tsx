"use client"

import Image from "next/image"
import { useState } from "react"
import { cn } from "@/lib/utils"

import { deleteWallet, saveWallet } from "@/actions/wallets"
import { CashCard, CashHeadline } from "@/components/app/cash-card"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { MoneyInput } from "@/components/app/money-input"
import { SegmentedControl } from "@/components/app/segmented-control"
import { Section } from "@/components/app/section"
import { WalletAvatar } from "@/components/app/wallet-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { WalletType } from "@/db/schema"
import { useFormAction } from "@/hooks/use-form-action"
import { WALLET_TYPES } from "@/lib/icons"
import { NO_LOGO, WALLET_LOGOS } from "@/lib/wallet-logos"
import type { WalletWithBalance } from "@/server/queries"

export function WalletManager({
  wallets,
  openNew = false,
}: {
  wallets: WalletWithBalance[]
  openNew?: boolean
}) {
  const [open, setOpen] = useState(openNew)
  const [editing, setEditing] = useState<WalletWithBalance | null>(null)
  const total = wallets.reduce((a, w) => a + w.balance, 0)

  function openDrawer(wallet: WalletWithBalance | null) {
    setEditing(wallet)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <CashCard>
        <CashHeadline
          label="Total saldo semua dompet"
          value={total}
          caption={`${wallets.length} dompet`}
        />
      </CashCard>

      <Section title="Dompet saya" footer="Ketuk dompet untuk mengubah atau menghapus.">
        <List>
          {wallets.map((w) => (
            <ListItem
              key={w.id}
              onClick={() => openDrawer(w)}
              leading={<WalletAvatar name={w.name} logo={w.logo} />}
              chevron
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-body">{w.name}</p>
                <p className="text-subhead text-muted-foreground">
                  {WALLET_TYPES[w.type].label}
                </p>
              </div>
              <Money
                value={w.balance}
                className={cn("shrink-0 text-body font-semibold", w.balance < 0 && "text-expense")}
              />
            </ListItem>
          ))}
        </List>
      </Section>

      <Button variant="outline" size="lg" onClick={() => openDrawer(null)}>
        + Tambah Dompet
      </Button>

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Dompet" : "Dompet Baru"}
      >
        <WalletForm
          key={editing?.id ?? "new"}
          wallet={editing}
          canDelete={wallets.length > 1}
          onDone={() => setOpen(false)}
        />
      </FormDrawer>
    </div>
  )
}

function WalletForm({
  wallet,
  canDelete,
  onDone,
}: {
  wallet: WalletWithBalance | null
  canDelete: boolean
  onDone: () => void
}) {
  const action = saveWallet.bind(null, wallet?.id ?? null)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}
  const [type, setType] = useState<WalletType>(wallet?.type ?? "bank")
  const [name, setName] = useState(wallet?.name ?? "")
  // "" = otomatis dari nama, NO_LOGO = tanpa logo, selain itu kunci logo.
  const [logo, setLogo] = useState(wallet?.logo ?? "")

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {/* Warna tidak lagi ditampilkan (tema monokrom), tapi tetap wajib di server. */}
      <input type="hidden" name="color" value={wallet?.color ?? "#1c1c1e"} />
      <input type="hidden" name="logo" value={logo} />
      <input type="hidden" name="type" value={type} />

      {/* Pratinjau + nama, seperti editor kategori. */}
      <div>
        <List className="flex flex-col items-center gap-4 rounded-3xl p-5">
          <WalletAvatar
            name={name || "?"}
            logo={logo || null}
            className="h-14 w-20 rounded-xl [&_img]:p-1.5 [&>span]:size-14 [&>span]:text-title-3"
          />
          <Input
            id="wallet-name"
            name="name"
            aria-label="Nama dompet"
            placeholder="mis. BCA, GoPay, Tunai"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            aria-invalid={!!errors.name}
            className="text-center text-title-3 font-semibold"
          />
        </List>
        <FieldMessage errors={errors.name} />
      </div>

      <div>
        <List className="rounded-3xl">
          <FormRow label="Saldo awal" invalid={!!errors.initialBalance}>
            <MoneyInput
              name="initialBalance"
              defaultValue={wallet?.initialBalance}
              aria-label="Saldo awal"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.initialBalance} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Saldo saat ini dihitung dari saldo awal + semua transaksi.
        </p>
      </div>

      <Section title="Jenis">
        <SegmentedControl
          label="Jenis dompet"
          items={(Object.keys(WALLET_TYPES) as WalletType[]).map((t) => ({
            value: t,
            label: WALLET_TYPES[t].label,
          }))}
          value={type}
          onValueChange={setType}
        />
      </Section>

      <Section title="Logo" footer="Otomatis: logo dipilih dari nama dompet.">
        <List className="rounded-3xl">
          <LogoPicker value={logo} onChange={setLogo} />
        </List>
        <FieldMessage errors={errors.logo} />
      </Section>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {wallet && canDelete && (
          <ConfirmDelete
            title={`Hapus dompet ${wallet.name}?`}
            description="Semua transaksi yang terkait dengan dompet ini juga akan ikut terhapus. Tindakan ini tidak bisa dibatalkan."
            onDelete={() => deleteWallet(wallet.id)}
            onDone={onDone}
            label="Hapus Dompet"
          />
        )}
      </div>
    </form>
  )
}

/** Pilihan logo: Otomatis, Tanpa logo, atau salah satu logo bank/e-wallet. */
function LogoPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (logo: string) => void
}) {
  const tile = (selected: boolean) =>
    cn(
      "flex h-10 items-center justify-center rounded-lg transition-all active:scale-95",
      selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : "opacity-90"
    )

  return (
    <div
      role="radiogroup"
      aria-label="Logo dompet"
      className="grid max-h-48 grid-cols-5 gap-2 overflow-y-auto p-3"
    >
      {[
        { key: "", label: "Otomatis" },
        { key: NO_LOGO, label: "Tanpa logo" },
      ].map((opt) => (
        <button
          key={opt.label}
          type="button"
          role="radio"
          aria-checked={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={cn(tile(value === opt.key), "bg-fill px-1 text-center text-caption-2 leading-tight font-semibold")}
        >
          {opt.label}
        </button>
      ))}
      {WALLET_LOGOS.map((l) => (
        <button
          key={l.key}
          type="button"
          role="radio"
          aria-checked={value === l.key}
          aria-label={l.label}
          onClick={() => onChange(l.key)}
          className={cn(tile(value === l.key), "relative bg-white")}
        >
          <Image src={`/logos/${l.file}`} alt="" fill sizes="64px" className="object-contain p-1" />
        </button>
      ))}
    </div>
  )
}
