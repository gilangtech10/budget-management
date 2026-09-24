# Dompetku — Pengelola Keuangan Pribadi

Aplikasi pencatat keuangan pribadi bergaya aplikasi mobile (mobile-first), dibangun dengan
**Next.js 16**, **shadcn/ui**, **Tailwind CSS v4**, **Drizzle ORM**, dan **PostgreSQL**.

## Fitur

- **Akun & login** — register/login email + password (bcrypt), session di database via cookie httpOnly.
- **Beranda** — total saldo (bisa disembunyikan), arus kas bulan ini, aksi cepat, dompet, anggaran, transaksi terakhir.
- **Transaksi** — pemasukan, pengeluaran, dan transfer antar dompet; filter per bulan & jenis.
- **Dompet** — Tunai, Bank, E-Wallet, dll. Saldo dihitung otomatis dari saldo awal + transaksi.
- **Statistik** — donut chart per kategori dan tren pemasukan vs pengeluaran 6 bulan.
- **Anggaran** — batas pengeluaran bulanan per kategori dengan indikator (aman / hampir habis / lewat).
- **Target tabungan** — target, tenggat, setor/tarik dana, saran setoran per bulan.
- **Kategori** — kustom ikon & warna.
- **Tema** terang/gelap/sistem, bisa di-install sebagai PWA ("Add to Home Screen").

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env        # lalu isi password PostgreSQL di DATABASE_URL
npm run db:setup            # membuat database + menjalankan migrasi
npm run dev                 # buka http://localhost:3000
```

Untuk mencoba di HP, jalankan `npm run dev -- -H 0.0.0.0` lalu buka `http://<IP-laptop>:3000`
dari HP yang terhubung ke Wi-Fi yang sama.

## Script

| Script | Keterangan |
| --- | --- |
| `npm run dev` | Server development |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run typecheck` / `npm run lint` | Pemeriksaan tipe & lint |
| `npm run db:create` | Membuat database dari `DATABASE_URL` bila belum ada |
| `npm run db:generate` | Membuat file migrasi baru setelah mengubah `src/db/schema.ts` |
| `npm run db:migrate` | Menjalankan migrasi |
| `npm run db:studio` | Membuka Drizzle Studio untuk melihat data |

## Struktur

```
src/
  actions/      Server actions (auth, transaksi, dompet, kategori, anggaran, tabungan)
  app/
    (auth)/     Halaman login & register
    (app)/      Halaman yang butuh login (beranda, transaksi, statistik, rencana, dll.)
  components/
    app/        Komponen aplikasi (bottom nav, form, chart, drawer, dll.)
    ui/         Komponen shadcn/ui
  db/           Schema Drizzle, koneksi, data default
  lib/          Utilitas (format Rupiah, tanggal, ikon, session)
  server/       Query data & pengecekan kepemilikan
  proxy.ts      Redirect ke /login bila belum ada cookie session
drizzle/        File migrasi SQL
```

Nominal disimpan sebagai bilangan bulat Rupiah (`bigint`), tanggal transaksi memakai zona waktu WIB.
