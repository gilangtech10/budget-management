"use client"

import { useRef, useState } from "react"
import { cn } from "@/lib/utils"

import { formatDate } from "@/lib/date"

/**
 * Pemilih tanggal ringkas ala iOS: teks "24 Sep 2026" di sisi kanan baris.
 * Input date asli ditumpuk transparan di atasnya, jadi saat diketuk tetap
 * membuka pemilih bawaan perangkat (roda tanggal di iPhone).
 */
export function DateInput({
  defaultValue,
  placeholder = "Pilih tanggal",
  className,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "value" | "defaultValue"> & {
  defaultValue?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(defaultValue ?? "")

  return (
    <span
      className={cn(
        // Senada dengan nilai di baris lain (abu-abu), biru saat sedang dipilih.
        "relative inline-flex h-11 shrink-0 items-center text-body text-muted-foreground tabular-nums transition-colors has-[:focus]:text-primary",
        className
      )}
    >
      {value ? formatDate(value) : placeholder}
      <input
        {...props}
        ref={inputRef}
        type="date"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          onChange?.(e)
        }}
        onClick={() => {
          // Di desktop, input transparan tidak otomatis membuka kalender.
          try {
            inputRef.current?.showPicker()
          } catch {
            // Browser lama tanpa showPicker tetap bisa lewat keyboard.
          }
        }}
        className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
      />
    </span>
  )
}
