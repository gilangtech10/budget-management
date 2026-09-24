import type { CategoryType } from "./schema"

type DefaultCategory = {
  name: string
  type: CategoryType
  icon: string
  color: string
}

/** Kategori yang otomatis dibuat untuk setiap user baru. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: "Makanan & Minuman", type: "expense", icon: "utensils", color: "#f97316" },
  { name: "Transportasi", type: "expense", icon: "car", color: "#3b82f6" },
  { name: "Belanja", type: "expense", icon: "shopping-bag", color: "#ec4899" },
  { name: "Tagihan", type: "expense", icon: "receipt", color: "#eab308" },
  { name: "Rumah", type: "expense", icon: "house", color: "#84cc16" },
  { name: "Hiburan", type: "expense", icon: "gamepad-2", color: "#8b5cf6" },
  { name: "Kesehatan", type: "expense", icon: "heart-pulse", color: "#ef4444" },
  { name: "Pendidikan", type: "expense", icon: "graduation-cap", color: "#06b6d4" },
  { name: "Lainnya", type: "expense", icon: "ellipsis", color: "#64748b" },
  { name: "Gaji", type: "income", icon: "briefcase", color: "#10b981" },
  { name: "Bonus", type: "income", icon: "gift", color: "#14b8a6" },
  { name: "Investasi", type: "income", icon: "trending-up", color: "#6366f1" },
  { name: "Lainnya", type: "income", icon: "ellipsis", color: "#64748b" },
]
