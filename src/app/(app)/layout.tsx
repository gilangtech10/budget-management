import { BottomNav } from "@/components/app/bottom-nav"
import { requireUser } from "@/lib/auth/session"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireUser()

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background sm:shadow-2xl">
      {children}
      <BottomNav />
    </div>
  )
}
