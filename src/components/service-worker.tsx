"use client"

import { useEffect } from "react"

// Service worker hanya tersedia di konteks aman (HTTPS atau localhost).
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {})
  }, [])

  return null
}
