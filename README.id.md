# Dompetku — Pengelola Keuangan Pribadi

[English](README.md) · **Bahasa Indonesia**

![Dompetku](.github/assets/banner.webp)

**Demo:** [budget-management-swart.vercel.app](https://budget-management-swart.vercel.app) (data dummy, tanpa login)

Aplikasi pencatat keuangan pribadi bergaya aplikasi mobile (mobile-first), dibangun dengan
**Next.js 16**, **shadcn/ui**, **Tailwind CSS v4**, **Drizzle ORM**, dan **PostgreSQL**.

## Fitur

- **Akun & login** — register/login username + password (bcrypt), session di database via cookie httpOnly.
  Ubah nama/username, ganti password (perangkat lain otomatis keluar), dan hapus akun.
- **Beranda** — total saldo (bisa disembunyikan), arus kas bulan ini, aksi cepat, dompet, anggaran, transaksi terakhir.
- **Transaksi** — pemasukan, pengeluaran, dan transfer antar dompet; filter per periode, jenis, dompet,
  kategori, serta pencarian catatan/kategori.
- **Transaksi berulang** — gaji, tagihan, langganan: pilih "Ulangi" (mingguan/bulanan/tahunan) saat mencatat;
  transaksi berikutnya dibuat otomatis saat jatuh tempo.
- **Dompet** — Tunai, Bank, E-Wallet, dll. Saldo dihitung otomatis dari saldo awal + transaksi.
  Halaman detail per dompet berisi mutasi & arus masuk/keluar, plus **penyesuaian saldo** agar sama dengan saldo asli.
- **Statistik** — donut chart per kategori dan tren pemasukan vs pengeluaran 6 bulan.
- **Anggaran** — batas pengeluaran bulanan per kategori dan/atau total, bisa berlaku setiap bulan atau khusus
  satu bulan, dengan opsi membawa sisa ke bulan berikutnya.
- **Target tabungan** — target, tenggat, setor/tarik dana, saran setoran per bulan.
- **Utang & piutang** — catat pinjaman ke/dari orang lain, jatuh tempo, dan cicilan pembayaran sampai lunas
  (terpisah dari saldo dompet).
- **Kategori** — kustom ikon & warna.
- **Ekspor CSV** — transaksi sesuai filter di halaman Transaksi, atau semuanya dari Profil.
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

## Deploy demo ke Vercel (tanpa database)

Import repo ini di Vercel lalu isi satu environment variable: `DEMO_MODE=true`.

Dalam mode demo, aplikasi memakai PostgreSQL di memori ([PGlite](https://pglite.dev)) yang otomatis berisi data dummy,
dan pengunjung langsung masuk sebagai akun demo tanpa login. Perubahan data bersifat sementara: hilang saat
server Vercel dimulai ulang, dan bisa berbeda antar-instance. Jangan dipakai untuk data asli.

Untuk pemakaian sungguhan, hapus `DEMO_MODE` dan isi `DATABASE_URL` dengan PostgreSQL online.

## Script

| Script | Keterangan |
| --- | --- |
| `npm run dev` | Server development |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run typecheck` / `npm run lint` | Pemeriksaan tipe & lint |
| `npm run db:create` | Membuat database dari `DATABASE_URL` bila belum ada |
| `npm run db:generate` | Membuat file migrasi baru setelah mengubah `src/db/schema.ts` |
| `npm run db:migrate` | Menjalankan migrasi |
| `npm run db:seed` | Membuat/me-reset akun demo (`demo` / `demo1234`) berisi data dummy 6 bulan |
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
