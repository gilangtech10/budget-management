const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

const compactFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
})

/** Rp 1.500.000 */
export function formatRupiah(value: number) {
  // Intl menambahkan spasi tak-terputus setelah "Rp"; samakan dengan spasi biasa.
  return rupiahFormatter.format(value).replace(/ /g, " ")
}

/** 1.500.000 */
export function formatNumber(value: number) {
  return numberFormatter.format(value)
}

/** 1,5 jt */
export function formatCompact(value: number) {
  return compactFormatter.format(value)
}

/** Ubah "1.500.000" (atau teks apa pun) menjadi 1500000. */
export function parseDigits(value: string) {
  const digits = value.replace(/\D/g, "")
  return digits ? Number(digits) : 0
}
