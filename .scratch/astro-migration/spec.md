# Spec Migrasi Hadirin: Laravel ke Fullstack Astro + shadcn/ui

## Ringkasan

Migrasi penuh aplikasi **Hadirin** (Sistem Daftar Hadir Online Berbasis QR Code & E-Signature BBKK Tanjung Priok) dari Laravel 11 + Livewire ke **Fullstack Astro SSR** (`output: 'server'`) dengan **React Islands (`shadcn/ui`)**, **Tailwind CSS v4**, dan **Drizzle ORM (`mysql2`)**, dengan 100% feature parity dan dukungan dual-target deploy (Vercel + Node.js control panel).

Referensi:
- [GLOSSARY.md](../../GLOSSARY.md)
- [ADR-0001](../../docs/adr/0001-astro-ssr-dual-target.md)

## Arsitektur & Konvensi

- **Struktur Astro Standar**:
  - `src/pages/`: SSR routes & API endpoints (mempertahankan path URL eksisting)
  - `src/layouts/`: Layout Astro (`AppLayout.astro`, `GuestLayout.astro`, `DisplayLayout.astro`)
  - `src/components/ui/`: Komponen `shadcn/ui` (React + Tailwind v4, tema hijau Kemenkes)
  - `src/components/`: Island React domain-specific (SignaturePad, SwafotoCapture, Geolocation, LiveCounter, tabel/modal admin)
  - `src/actions/`: Astro Actions + validasi `zod`
  - `src/lib/`: Service domain (`auth`, `collision`, `geofence`, `audit`, `config`, `qr`, `export-excel`, `export-pdf`, `signature`, `swafoto`)
  - `src/db/`: Drizzle schema (15 migrasi Laravel), koneksi `mysql2` auto-SSL (`cert/cacert.pem`), dan CLI scripts (`admin:reset`)
  - `src/middleware.ts`: Security headers, session decoding (`jose`), RBAC guard, dan status `Kegiatan` guard
- **Dual-Target Build**:
  - `DEPLOY_TARGET=vercel` (default): `@astrojs/vercel`
  - `DEPLOY_TARGET=node`: `@astrojs/node` (`mode: 'standalone'`)

## Skema Database (Parity 15 Migrasi Laravel)

Tabel yang dikelola via Drizzle ORM (`mysql2`):
1. `users`: `id` (uuid), `username` (unique), `name`, `email` (unique nullable), `password` (`$2y$` bcrypt compatible), `role` (`SUPER_ADMIN` | `ADMIN_TIM_KERJA`), `work_unit`, `remember_token`, timestamps.
2. `rooms`: `id` (uuid), `name` (unique), `capacity`, `is_active`, timestamps.
3. `events`: `id` (uuid), `title`, `room_id` (FK), `event_date`, `start_minutes`, `end_minutes`, `work_unit`, `status` (`PENDING` | `APPROVED` | `REJECTED` | `CLOSED`), `rejection_note`, `qr_token` (uuid unique), `config_fields` (json), `created_by` (FK), `pimpinan_name`, `pimpinan_nip`, `pimpinan_position`, `pimpinan_signature` (`mediumText`), `pimpinan_date_text`, timestamps.
4. `attendees`: `id` (uuid), `event_id` (FK), `full_name`, `agency`, `is_internal`, `gender` (`LAKI_LAKI` | `PEREMPUAN`), `nip_or_id`, `position`, `phone`, `address`, `bank_name`, `bank_account_no`, `bank_account_name`, `coordinates`, `swafoto_data` (`mediumText`), `signature_data` (`mediumText`), `created_at` — unique `(event_id, nip_or_id)`.
5. `evaluations`: `id` (uuid), `attendee_id` (FK unique), `rating` (`SANGAT_BAIK` | `BAIK` | `CUKUP` | `KURANG`), `feedback`, `created_at`.
6. `audit_logs`: `id` (autoinc), `timestamp`, `username`, `action`, `detail`, `ip_address`.
7. `app_configs`: `id` (autoinc), `config_key` (unique), `config_value` (json), timestamps.
8. `work_locations`: `id` (uuid), `name`, `code`, `type`, `latitude` (10,7), `longitude` (10,7), `radius_meters`, `address`, `is_active`, timestamps.
9. `signatories`: `id` (uuid), `user_id` (FK), `name`, `nip`, `position`, `signature_data` (`mediumText`), `is_default`, timestamps.

## Peta Rute & Parity Fitur

- **Publik & Auth**:
  - `GET /` -> redirect ke `/login`
  - `GET/POST /login`, `POST /logout`: verifikasi `bcryptjs` (`$2y$` compatible), rate limit 10 gagal / 15 menit via `audit_logs`, stateless encrypted HTTP-only cookie (`jose`, TTL 8 jam), quick-fill dev hanya saat `import.meta.env.DEV`.
  - `GET /display/[token]`, `GET /api/display/[token]/stats`: layar 16:9 dark mode, QR SVG (`uqr`), polling 5 detik + modal daftar `Peserta`.
  - `GET/POST /presensi/[token]`, `GET/POST /presensi/[token]/survey/[attendee]`, `GET /presensi/[token]/success/[attendee]`: validasi dinamis `config_fields`, cegah duplikasi, geofencing Haversine vs `work_locations`, `signature_pad`, swafoto, signed cookie kepemilikan `attendee`.
- **Super Admin (`/super-admin/*`)**:
  - `/super-admin/dashboard`: metrik, IKM%, `Kegiatan` terbaru, okupansi `Ruang Rapat` hari ini.
  - `/super-admin/events`: tab status, approve/reject (wajib catatan), toggle `APPROVED`/`CLOSED`, ubah Pimpinan Kegiatan, export Excel/PDF, hapus.
  - `/super-admin/rooms`: CRUD `Ruang Rapat` & toggle aktif.
  - `/super-admin/users`: CRUD akun `ADMIN_TIM_KERJA`.
  - `/super-admin/audit-logs`: filter & paginasi 25/halaman.
  - `/super-admin/config`: pengaturan geofence, CRUD `Lokasi Kerja`, tes koordinat live.
- **Admin Tim Kerja (`/admin-tim-kerja/*`)**:
  - `/admin-tim-kerja/events` (+ `/create`, `/[event]/edit`): validasi H-1, deteksi bentrok jadwal ruangan, 10 toggle `config_fields`, Pimpinan Kegiatan.
  - `/admin-tim-kerja/events/[event]/monitor`: daftar `Peserta` (paginasi 25), tambah/edit/hapus `Peserta`, preview TTD & swafoto, export Excel/PDF.
  - `/admin-tim-kerja/signatories`: CRUD `Profil Penandatangan` + set default.
- **Export SPJ**:
  - Excel (`.xlsx`) via `exceljs`: kolom dinamis, sanitasi formula injection, embed PNG TTD & JPEG swafoto, kop dinas & blok TTD Pimpinan (fallback: event `pimpinan_*` -> default `Signatory` creator -> `INFO_PIMPINAN`).
  - PDF A4 Landscape via `pdfmake`: embed PNG TTD & JPEG swafoto, kop dinas & blok TTD Pimpinan.
