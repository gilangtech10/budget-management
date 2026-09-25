"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { adjustWalletBalance } from "@/actions/wallets"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { MoneyInput } from "@/components/app/money-input"
import { WalletForm } from "@/components/app/wallet-manager"
import { useFormAction } from "@/hooks/use-form-action"
import { formatRupiah } from "@/lib/format"
import type { WalletWithBalance } from "@/server/queries"

/** Aksi di halaman detail dompet: sesuaikan saldo & edit/hapus. */
export function WalletActions({
  wallet,
  canDelete,
}: {
  wallet: WalletWithBalance
  canDelete: boolean
}) {
  const router = useRouter()
  const [sheet, setSheet] = useState<"adjust" | "edit" | null>(null)
  const close = () => setSheet(null)

  return (
    <>
      <List>
        <ListItem
          onClick={() => setSheet("adjust")}
          title="Sesuaikan Saldo"
          chevron={false}
        />
        <ListItem onClick={() => setSheet("edit")} title="Edit Dompet" chevron={false} />
      </List>

      <FormDrawer
        open={sheet === "adjust"}
        onOpenChange={(o) => !o && close()}
        title="Sesuaikan Saldo"
      >
        <AdjustForm key={String(sheet === "adjust")} wallet={wallet} onDone={close} />
      </FormDrawer>

      <FormDrawer open={sheet === "edit"} onOpenChange={(o) => !o && close()} title="Edit Dompet">
        <WalletForm
          wallet={wallet}
          canDelete={canDelete}
          onDone={close}
          onDeleted={() => router.replace("/dompet")}
        />
      </FormDrawer>
    </>
  )
}

function AdjustForm({
  wallet,
  onDone,
}: {
  wallet: WalletWithBalance
  onDone: () => void
}) {
  const action = adjustWalletBalance.bind(null, wallet.id)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <FormRow label="Saldo di aplikasi">
            <span className="text-body text-muted-foreground tabular-nums">
              {formatRupiah(wallet.balance)}
            </span>
          </FormRow>
          <FormRow label="Saldo sebenarnya" invalid={!!errors.balance}>
            <MoneyInput
              name="balance"
              defaultValue={Math.max(wallet.balance, 0)}
              invalid={!!errors.balance}
              aria-label="Saldo sebenarnya"
              autoFocus
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.balance} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Masukkan saldo sesuai rekening atau aplikasi aslinya. Selisihnya dicatat
          hari ini sebagai transaksi berkategori “Penyesuaian Saldo”.
        </p>
      </div>

      <SubmitButton pending={pending}>Sesuaikan</SubmitButton>
    </form>
  )
}
