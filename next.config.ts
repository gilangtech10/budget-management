import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Ada package-lock.json di folder home, jadi tetapkan root proyek secara eksplisit.
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig
