import { NextResponse, type NextRequest } from "next/server"

import { DEMO_MODE } from "@/lib/demo"

const PUBLIC_PATHS = ["/login", "/register"]

// Pemeriksaan optimistis: hanya cek keberadaan cookie. Validasi session yang
// sebenarnya dilakukan di server (requireUser) saat data diakses.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))
  const hasSession = request.cookies.has("session")

  if (!DEMO_MODE && !isPublic && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest|sw\\.js|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
}
