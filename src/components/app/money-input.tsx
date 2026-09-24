"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

import { formatNumber, parseDigits } from "@/lib/format"

/**
 * Input nominal Rupiah dengan pemisah ribuan otomatis ("1.500.000").
 * Nilai yang dikirim ke server tetap berupa teks; server membuang karakter non-angka.
 * - `row`: rata kanan, untuk baris grouped list.
 * - `hero`: angka besar di tengah layar.
 * - `large`: angka besar rata kiri, untuk kartu nominal di form.
 */
export function MoneyInput({
  name,
  defaultValue,
  variant = "row",
  className,
  invalid,
  ...props
}: Omit<React.ComponentProps<"input">, "defaultValue" | "value" | "onChange"> & {
  name: string
  defaultValue?: number | null
  variant?: "row" | "hero" | "large"
  invalid?: boolean
}) {
  const [value, setValue] = useState(
    defaultValue ? formatNumber(defaultValue) : ""
  )
  const hero = variant === "hero"
  const large = variant === "large"

  return (
    <div
      className={cn(
        "flex min-w-0 items-baseline",
        hero && "justify-center gap-1.5",
        large && "w-full gap-1.5",
        variant === "row" && "w-full justify-end gap-1",
        className
      )}
    >
      <span
        className={cn(
          "shrink-0 text-muted-foreground",
          hero || large ? "text-title-3 font-semibold" : "text-body"
        )}
      >
        Rp
      </span>
      <input
        {...props}
        name={name}
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => {
          const n = parseDigits(e.target.value)
          setValue(n ? formatNumber(n) : "")
        }}
        // Lebar mengikuti isi agar "Rp" tetap menempel pada angka.
        style={
          large
            ? undefined
            : { width: `calc(${Math.max(value.length, 1)}ch + 0.1em)` }
        }
        className={cn(
          "min-w-0 bg-transparent tabular-nums outline-none placeholder:text-tertiary-foreground",
          hero && "max-w-full text-[2.75rem] leading-none font-semibold tracking-tight",
          large && "w-full text-title-1 font-semibold",
          variant === "row" && "max-w-full text-right text-body",
          invalid && "placeholder:text-destructive/60"
        )}
      />
    </div>
  )
}
