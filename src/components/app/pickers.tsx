"use client"

import { cn } from "@/lib/utils"

import { COLORS, ICON_KEYS, getIcon } from "@/lib/icons"

/** Pilihan warna berbentuk lingkaran; yang terpilih diberi cincin, seperti di Reminders. */
export function ColorPicker({
  name,
  value,
  onChange,
}: {
  name: string
  value: string
  onChange: (color: string) => void
}) {
  return (
    <div role="radiogroup" aria-label="Warna" className="grid grid-cols-6 gap-3 p-4">
      <input type="hidden" name={name} value={value} />
      {COLORS.map((color) => {
        const selected = value === color
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color}
            onClick={() => onChange(color)}
            className="flex aspect-square items-center justify-center rounded-full transition-transform active:scale-90"
            style={{ boxShadow: selected ? `0 0 0 2.5px ${color}` : undefined }}
          >
            <span
              className={cn(
                "rounded-full transition-all",
                selected ? "size-[calc(100%-7px)]" : "size-full"
              )}
              style={{ backgroundColor: color }}
            />
          </button>
        )
      })}
    </div>
  )
}

export function IconPicker({
  name,
  value,
  color,
  onChange,
}: {
  name: string
  value: string
  color?: string
  onChange: (icon: string) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Ikon"
      className="grid max-h-52 grid-cols-6 gap-2 overflow-y-auto p-4"
    >
      <input type="hidden" name={name} value={value} />
      {ICON_KEYS.map((key) => {
        const Icon = getIcon(key)
        const selected = value === key
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={key}
            onClick={() => onChange(key)}
            className={cn(
              "flex aspect-square items-center justify-center rounded-full transition-all active:scale-90",
              !selected && "bg-fill text-muted-foreground",
              selected && (color ? "text-white" : "bg-foreground text-background")
            )}
            style={selected && color ? { backgroundColor: color } : undefined}
          >
            <Icon className="size-5" />
          </button>
        )
      })}
    </div>
  )
}
