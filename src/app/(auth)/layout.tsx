import { redirect } from "next/navigation"
import { Wallet } from "lucide-react"

import { getCurrentUser } from "@/lib/auth/session"

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (await getCurrentUser()) redirect("/")

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background px-4 sm:shadow-2xl">
      <header className="flex flex-col items-center pt-16 pb-8 text-center">
        {/* Ikon aplikasi berbentuk squircle, seperti di layar utama iOS. */}
        <span className="flex size-20 items-center justify-center rounded-[1.4rem] bg-[linear-gradient(160deg,#3a3a3c_0%,#111112_55%,#000_100%)] text-white shadow-[0_8px_24px_-6px_rgb(0_0_0/0.45)] dark:shadow-none dark:ring-[0.5px] dark:ring-white/20 dark:ring-inset">
          <Wallet className="size-10" strokeWidth={2} />
        </span>
        <h1 className="mt-5 text-title-1 font-bold">Dompetku</h1>
        <p className="mt-1 text-subhead text-muted-foreground">
          Atur uangmu, capai tujuanmu.
        </p>
      </header>
      <main className="flex-1 pb-8">{children}</main>
    </div>
  )
}
