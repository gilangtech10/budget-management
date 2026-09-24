"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"

import { SegmentedControl } from "@/components/app/segmented-control"

type Theme = "light" | "dark" | "system"

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
  { value: "system", label: "Otomatis" },
]

const noop = () => () => {}

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  // Tema baru diketahui setelah hydrate; hindari mismatch server/klien.
  const mounted = useSyncExternalStore(noop, () => true, () => false)

  return (
    <SegmentedControl
      label="Tampilan"
      items={OPTIONS}
      value={mounted ? (theme as Theme) : undefined}
      onValueChange={setTheme}
    />
  )
}
