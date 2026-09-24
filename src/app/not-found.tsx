import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-2 bg-background px-8 text-center">
      <h1 className="text-title-2 font-bold">Halaman tidak ditemukan</h1>
      <p className="text-subhead text-muted-foreground">
        Data yang kamu cari mungkin sudah dihapus.
      </p>
      <Button asChild className="mt-4 h-11 px-6 text-body">
        <Link href="/">Kembali ke Beranda</Link>
      </Button>
    </main>
  )
}
