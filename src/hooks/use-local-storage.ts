"use client"

import { useCallback, useSyncExternalStore } from "react"

const EVENT = "local-storage-change"

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(EVENT, callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(EVENT, callback)
  }
}

function read(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Preferensi boolean sederhana yang tersimpan di localStorage perangkat. */
export function useLocalStorageFlag(key: string, fallback = false) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  )
  const value = raw === null ? fallback : raw === "1"

  const setValue = useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, next ? "1" : "0")
      } catch {
        // Abaikan bila storage tidak tersedia (mis. mode privat).
      }
      window.dispatchEvent(new Event(EVENT))
    },
    [key]
  )

  return [value, setValue] as const
}
