/**
 * Logo bank & e-wallet Indonesia (sumber: Wikimedia Commons), disimpan di
 * /public/logos. Logo bisa dipilih manual di form dompet; bila tidak dipilih,
 * ditebak dari nama dompet. Urutan penting untuk pencocokan otomatis: pola
 * yang lebih spesifik harus di atas (mis. "BCA Digital" sebelum "BCA").
 */
export const WALLET_LOGOS = [
  { key: "blu", label: "blu", file: "blu.svg", pattern: /\bblu\b|bca\s*digital/i },
  { key: "bca", label: "BCA", file: "bca.svg", pattern: /\bbca\b|central asia/i },
  { key: "bsi", label: "BSI", file: "bsi.svg", pattern: /\bbsi\b|syariah indonesia/i },
  { key: "bri", label: "BRI", file: "bri.svg", pattern: /\bbri(mo)?\b|rakyat indonesia/i },
  { key: "bni", label: "BNI", file: "bni.svg", pattern: /\bbni\b|negara indonesia/i },
  { key: "mandiri", label: "Mandiri", file: "mandiri.svg", pattern: /mandiri|livin/i },
  { key: "btn", label: "BTN", file: "btn.svg", pattern: /\bbtn\b|tabungan negara/i },
  { key: "cimb", label: "CIMB Niaga", file: "cimb.svg", pattern: /cimb|niaga|\bocto\b/i },
  { key: "permata", label: "Permata", file: "permata.svg", pattern: /permata/i },
  { key: "danamon", label: "Danamon", file: "danamon.svg", pattern: /danamon/i },
  { key: "ocbc", label: "OCBC", file: "ocbc.svg", pattern: /ocbc|nisp|\bnyala\b/i },
  { key: "maybank", label: "Maybank", file: "maybank.png", pattern: /maybank/i },
  { key: "panin", label: "Panin", file: "panin.svg", pattern: /panin/i },
  { key: "mega", label: "Bank Mega", file: "mega.svg", pattern: /\bbank\s*mega\b|^mega\b/i },
  { key: "smbc", label: "SMBC", file: "smbc.svg", pattern: /smbc|btpn|jenius/i },
  { key: "jago", label: "Jago", file: "jago.svg", pattern: /\bjago\b/i },
  { key: "seabank", label: "SeaBank", file: "seabank.svg", pattern: /sea\s*bank/i },
  { key: "superbank", label: "Superbank", file: "superbank.svg", pattern: /super\s*bank/i },
  { key: "allo", label: "Allo Bank", file: "allo.svg", pattern: /\ballo\b/i },
  { key: "neo", label: "Neo", file: "neo.png", pattern: /\bneo\b|neo\s*commerce|neobank/i },
  { key: "gopay", label: "GoPay", file: "gopay.svg", pattern: /go-?pay/i },
  { key: "ovo", label: "OVO", file: "ovo.svg", pattern: /\bovo\b/i },
  // "Dana darurat" dkk. adalah nama tabungan, bukan e-wallet DANA.
  {
    key: "dana",
    label: "DANA",
    file: "dana.svg",
    pattern: /\bdana\b(?!\s+(darurat|pensiun|cadangan|tabungan|kas|pendidikan|liburan))/i,
  },
  { key: "linkaja", label: "LinkAja", file: "linkaja.svg", pattern: /link\s*aja/i },
  { key: "flip", label: "Flip", file: "flip.png", pattern: /\bflip\b/i },
] as const

export type WalletLogoKey = (typeof WALLET_LOGOS)[number]["key"]

/** Nilai khusus: tampilkan monogram meski nama dompet dikenali. */
export const NO_LOGO = "none"

export const WALLET_LOGO_KEYS: string[] = WALLET_LOGOS.map((l) => l.key)

/**
 * Path logo dompet. `logo` hasil pilihan manual diutamakan; bila kosong,
 * ditebak dari nama. Mengembalikan null untuk monogram.
 */
export function getWalletLogo(name: string, logo?: string | null): string | null {
  if (logo === NO_LOGO) return null
  const brand = logo
    ? WALLET_LOGOS.find((b) => b.key === logo)
    : WALLET_LOGOS.find((b) => b.pattern.test(name))
  return brand ? `/logos/${brand.file}` : null
}
