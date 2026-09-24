import type { Metadata } from "next"

import { PageHeader } from "@/components/app/page-header"
import { WalletManager } from "@/components/app/wallet-manager"
import { requireUser } from "@/lib/auth/session"
import { getWallets } from "@/server/queries"

export const metadata: Metadata = { title: "Dompet" }

export default async function WalletsPage({ searchParams }: PageProps<"/dompet">) {
  const user = await requireUser()
  const { baru } = await searchParams
  const wallets = await getWallets(user.id)

  return (
    <>
      <PageHeader title="Dompet" backHref="/" />
      <main className="px-4 pb-24">
        <WalletManager wallets={wallets} openNew={baru === "1"} />
      </main>
    </>
  )
}
