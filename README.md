# Hadir In — BBKK Tanjung Priok

Sistem Daftar Hadir Online Berbasis QR Code, Tanda Tangan Elektronik (*E-Signature*), Swafoto, Geofencing, dan Survei Indeks Kepuasan Masyarakat (IKM) untuk kegiatan kedinasan Balai Besar Kekarantinaan Kesehatan (BBKK) Tanjung Priok.

## Tech Stack

- **Framework**: Astro SSR (`output: 'server'`) dengan React Islands
- **UI & Styling**: `shadcn/ui`, Tailwind CSS v4, `lucide-react`
- **Database & ORM**: MySQL / TiDB Cloud (`mysql2` + auto-SSL `cert/cacert.pem`) dengan Drizzle ORM
- **Auth & Validasi**: Stateless encrypted cookie (`jose`), verifikasi password `bcryptjs` (kompatibel hash `$2y$`), validasi `zod`, rate limit login via `audit_logs`
- **Media, QR & Export SPJ**: `signature_pad`, `uqr` (QR SVG), `exceljs` (`.xlsx`), `pdfmake` (`.pdf` A4 landscape)
- **Adapter Deploy**: `@astrojs/vercel` (default) dan `@astrojs/node` (`DEPLOY_TARGET=node`)

## Fitur Utama

- **Super Admin (`/super-admin/*`)**: Dasbor statistik & skor IKM, okupansi ruang rapat hari ini, verifikasi/approve/reject/buka-tutup kegiatan, CRUD ruang rapat, CRUD akun Admin Tim Kerja, audit log sistem, serta pengaturan kebijakan geofencing & lokasi kerja.
- **Admin Tim Kerja (`/admin-tim-kerja/*`)**: Pengajuan kegiatan (aturan minimal H-1 dan deteksi bentrok ruang/jam otomatis), konfigurasi dinamis kolom formulir presensi, monitor & CRUD peserta, profil penandatangan, pengesahan Pimpinan Kegiatan, serta unduh SPJ Excel & PDF.
- **Display Mode (`/display/[token]`)**: Tampilan proyektor 16:9 dengan QR Code dinamis dan penghitung peserta live (polling 5 detik).
- **Presensi Peserta (`/presensi/[token]`)**: Formulir mobile-first sesuai konfigurasi kegiatan, deteksi GPS/geofencing, swafoto, tanda tangan digital kanvas, rekening transport kondisional, dan survei IKM.

## Setup Lokal

1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu sesuaikan nilainya (`AUTH_SECRET` min. 32 karakter serta `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`):
   ```bash
   cp .env.example .env
   ```
3. Sinkronkan skema tabel ke MySQL/TiDB:
   ```bash
   npm run db:push
   ```
4. Buat atau reset akun Super Admin:
   ```bash
   npm run admin:reset -- --username=superadmin --password=PasswordPilihanAnda
   ```
5. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

## Script Tersedia

| Script | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Astro dev server (`http://localhost:4321`) |
| `npm run build` | Build SSR untuk target Vercel (`@astrojs/vercel`) |
| `npm run build:node` | Build SSR standalone untuk server Node.js (`@astrojs/node`) |
| `npm run start:node` | Menjalankan hasil build Node.js (`./dist/server/entry.mjs`) |
| `npm run db:generate` | Generate file migrasi SQL Drizzle |
| `npm run db:push` | Push skema `src/db/schema.ts` ke database |
| `npm run admin:reset` | Membuat atau me-reset akun `SUPER_ADMIN` |

## Struktur Direktori

```text
├── cert/cacert.pem          # CA bundle untuk koneksi SSL TiDB / MySQL non-lokal
├── docs/
│   ├── adr/                 # Architecture Decision Records
│   └── agents/              # Konfigurasi issue tracker & domain docs
├── src/
│   ├── components/          # Komponen React Islands & primitives shadcn/ui
│   ├── db/                  # Skema Drizzle, koneksi mysql2, dan CLI reset admin
│   ├── layouts/             # Layout Astro (Base, App, Guest, Display)
│   ├── lib/                 # Auth, collision, geofence, QR, export Excel/PDF, services
│   ├── pages/               # Rute SSR dan endpoint API
│   ├── styles/              # Tailwind CSS v4 & tema Kemenkes
│   └── middleware.ts        # Security headers, session decode, dan guard RBAC
├── AGENTS.md
├── GLOSSARY.md
├── astro.config.mjs
├── components.json
├── drizzle.config.ts
└── vercel.json
```
