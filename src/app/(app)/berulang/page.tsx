import type { Metadata } from "next"
import Link from "next/link"

import { EmptyState } from "@/components/app/empty-state"
import { PageHeader } from "@/components/app/page-header"
import { RecurringManager } from "@/components/app/recurring-manager"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getRecurring } from "@/server/queries"

export const metadata: Metadata = { title: "Transaksi Berulang" }

export default async function RecurringPage() {
  const user = await requireUser()
  const items = await getRecurring(user.id)

  return (
    <>
      <PageHeader title="Transaksi Berulang" backHref="/profil" />
      <main className="flex flex-col gap-6 px-4 pb-24">
        {items.length ? (
          <RecurringManager items={items} />
        ) : (
          <EmptyState
            title="Belum ada transaksi berulang"
            description="Saat mencatat transaksi, pilih “Ulangi” untuk gaji, tagihan, atau langganan yang rutin."
            action={
              <Button asChild size="sm" variant="secondary">
                <Link href="/transaksi/baru">Catat Transaksi</Link>
              </Button>
            }
          />
        )}
      </main>
    </>
  )
}
