import { renderAppIcon } from "@/lib/app-icon"

// Ikon PNG untuk manifest PWA (Android/Chrome butuh 192 & 512).
const SIZES = ["192", "512"]

export const dynamicParams = false

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }))
}

export async function GET(_req: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params
  return renderAppIcon(Number(size))
}
