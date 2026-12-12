import type { NextConfig } from "next"

const isDev = process.env.NODE_ENV === "development"

// Akses dev server lewat Tailscale: IP tailnet (100.x.y.z) dan MagicDNS
// (<mesin>.<tailnet>.ts.net, termasuk HTTPS dari `tailscale serve`).
const tailscaleHosts = ["100.*.*.*", "**.ts.net"]

const nextConfig: NextConfig = {
  // Ada package-lock.json di folder home, jadi tetapkan root proyek secara eksplisit.
  turbopack: {
    root: __dirname,
  },
  // Database mode demo (src/db/demo.ts) membaca file wasm & migrasi saat runtime.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: {
    "/*": ["drizzle/**/*", "node_modules/@electric-sql/pglite/dist/*.{wasm,data}"],
  },
  allowedDevOrigins: tailscaleHosts,
  // Server Actions memeriksa Origin vs Host; izinkan host Tailscale hanya saat dev
  // (misalnya di belakang `tailscale serve` yang meneruskan ke localhost).
  ...(isDev && {
    experimental: {
      serverActions: { allowedOrigins: tailscaleHosts },
    },
  }),
  async headers() {
    return [
      {
        // Service worker harus selalu diambil ulang agar pembaruan cepat terpasang.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ]
  },
}

export default nextConfig
