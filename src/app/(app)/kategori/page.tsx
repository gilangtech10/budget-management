import type { Metadata } from "next"

import { CategoryManager } from "@/components/app/category-manager"
import { PageHeader } from "@/components/app/page-header"
import { SegmentedControl } from "@/components/app/segmented-control"
import type { CategoryType } from "@/db/schema"
import { requireUser } from "@/lib/auth/session"
import { getCategories } from "@/server/queries"

export const metadata: Metadata = { title: "Kategori" }

export default async function CategoriesPage({
  searchParams,
}: PageProps<"/kategori">) {
  const user = await requireUser()
  const sp = await searchParams
  const type: CategoryType = sp.type === "income" ? "income" : "expense"
  const categories = await getCategories(user.id, type)

  return (
    <>
      <PageHeader title="Kategori" backHref="/profil" />
      <main className="flex flex-col gap-6 px-4 pb-24">
        <SegmentedControl
          label="Jenis kategori"
          items={[
            { value: "expense", label: "Pengeluaran", href: "/kategori" },
            { value: "income", label: "Pemasukan", href: "/kategori?type=income" },
          ]}
          value={type}
        />
        <CategoryManager key={type} categories={categories} type={type} />
      </main>
    </>
  )
}
