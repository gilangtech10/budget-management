"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useEffectEvent, useState } from "react"
import { Check, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"

import { CategoryIcon } from "@/components/app/category-icon"
import { SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { Section } from "@/components/app/section"
import { WalletAvatar } from "@/components/app/wallet-avatar"
import type { Category } from "@/db/schema"
import type { WalletWithBalance } from "@/server/queries"

type Option = { id: string; name: string }

/**
 * Kolom cari + filter dompet/kategori untuk daftar transaksi. Semua state
 * disimpan di URL (`q`, `dompet`, `kategori`) sehingga halaman tetap server-rendered.
 */
export function TransactionFilters({
  wallets,
  categories,
}: {
  wallets: Pick<WalletWithBalance, "id" | "name" | "logo">[]
  /** Kategori yang relevan dengan filter jenis saat ini. */
  categories: Pick<Category, "id" | "name" | "icon" | "color">[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const walletId = searchParams.get("dompet") ?? ""
  const categoryId = searchParams.get("kategori") ?? ""

  const [query, setQuery] = useState(searchParams.get("q") ?? "")
  const [open, setOpen] = useState(false)
  const [draftWallet, setDraftWallet] = useState(walletId)
  const [draftCategory, setDraftCategory] = useState(categoryId)

  function navigate(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  // Cari otomatis setelah berhenti mengetik.
  const search = useEffectEvent((q: string) => navigate({ q }))
  const currentQ = searchParams.get("q") ?? ""
  useEffect(() => {
    const q = query.trim()
    if (q === currentQ) return
    const timer = setTimeout(() => search(q), 350)
    return () => clearTimeout(timer)
  }, [query, currentQ])

  const wallet = wallets.find((w) => w.id === walletId)
  const category = categories.find((c) => c.id === categoryId)
  const activeCount = Number(Boolean(wallet)) + Number(Boolean(category))

  function openFilters() {
    setDraftWallet(walletId)
    setDraftCategory(categoryId)
    setOpen(true)
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-xl bg-fill px-2.5">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" strokeWidth={2.5} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari catatan atau kategori"
            aria-label="Cari transaksi"
            enterKeyHint="search"
            maxLength={100}
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setQuery("")}
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted-foreground/60 text-background"
            >
              <X className="size-3" strokeWidth={3} />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={openFilters}
          className="tap shrink-0 text-body text-primary"
        >
          Filter{activeCount > 0 && ` (${activeCount})`}
        </button>
      </div>

      {activeCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {wallet && (
            <FilterChip label={wallet.name} onClear={() => navigate({ dompet: "" })} />
          )}
          {category && (
            <FilterChip label={category.name} onClear={() => navigate({ kategori: "" })} />
          )}
        </div>
      )}

      <FormDrawer open={open} onOpenChange={setOpen} title="Filter">
        <div className="flex flex-col gap-6">
          <OptionList
            title="Dompet"
            options={wallets}
            value={draftWallet}
            onChange={setDraftWallet}
            leading={(w) => <WalletAvatar name={w.name} logo={w.logo} size="sm" />}
          />
          {categories.length > 0 && (
            <OptionList
              title="Kategori"
              options={categories}
              value={draftCategory}
              onChange={setDraftCategory}
              leading={(c) => <CategoryIcon icon={c.icon} color={c.color} size="sm" />}
            />
          )}
          <div className="flex flex-col gap-3">
            <SubmitButton
              type="button"
              pending={false}
              onClick={() => {
                navigate({ dompet: draftWallet, kategori: draftCategory })
                setOpen(false)
              }}
            >
              Terapkan
            </SubmitButton>
            {(draftWallet || draftCategory) && (
              <button
                type="button"
                onClick={() => {
                  setDraftWallet("")
                  setDraftCategory("")
                }}
                className="tap mx-auto h-10 px-4 text-subhead font-medium text-primary"
              >
                Atur Ulang
              </button>
            )}
          </div>
        </div>
      </FormDrawer>
    </div>
  )
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={`Hapus filter ${label}`}
      className="flex h-7 max-w-full items-center gap-1 rounded-full bg-fill pr-2 pl-3 text-footnote font-medium transition-transform active:scale-95"
    >
      <span className="truncate">{label}</span>
      <X aria-hidden className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={2.5} />
    </button>
  )
}

function OptionList<T extends Option>({
  title,
  options,
  value,
  onChange,
  leading,
}: {
  title: string
  options: T[]
  value: string
  onChange: (id: string) => void
  leading: (option: T) => React.ReactNode
}) {
  const row = (id: string, label: string, lead?: React.ReactNode) => (
    <ListItem
      key={id || "all"}
      onClick={() => onChange(id)}
      role="radio"
      aria-checked={value === id}
      chevron={false}
      leading={lead}
    >
      <span className="min-w-0 flex-1 truncate text-body">{label}</span>
      <Check
        aria-hidden
        className={cn("size-5 shrink-0 text-primary", value !== id && "invisible")}
        strokeWidth={2.5}
      />
    </ListItem>
  )

  return (
    <Section title={title}>
      <List role="radiogroup" aria-label={title} className="max-h-72 overflow-y-auto">
        {row("", "Semua")}
        {options.map((o) => row(o.id, o.name, leading(o)))}
      </List>
    </Section>
  )
}
