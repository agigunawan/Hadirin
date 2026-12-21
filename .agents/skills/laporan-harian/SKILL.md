---
name: laporan-harian
description: Susun laporan harian resmi proyek PPID BBKK Tanjung Priok dari catatan tanggal hari ini di CATATAN_HARIAN.md. Catatan berbentuk daftar (bullet) diubah menjadi kalimat dan paragraf mengalir, bukan list. Menghasilkan 3 field wajib, masing-masing minimal 500 karakter, dalam satu blok kode siap copy-paste.
---

# Laporan Harian PPID BBKK Tanjung Priok

Skill ini mengubah catatan kerja hari ini menjadi laporan harian resmi dalam bentuk **narasi kalimat**, bukan daftar poin.

Trigger: `/laporan-harian` atau `/Laporan-Harian`, dipanggil oleh user atau agent di akhir sesi atau hari kerja.

---

## Prinsip Utama

`CATATAN_HARIAN.md` berisi **bullet list** (satu bullet = satu pekerjaan). Laporan **tidak boleh** menyalin bentuk itu. Tugas skill ini adalah menjahit bullet-bullet tersebut menjadi paragraf yang mengalir, dengan urutan, sebab-akibat, dan kata penghubung.

---

## Prosedur Eksekusi

### 1. Sumber Data (Hanya Hari Ini)
- Baca `CATATAN_HARIAN.md` di root repositori.
- Cari heading tanggal lokal hari ini, format `## [Hari], [DD] [Nama Bulan] [YYYY]` (contoh: `## Kamis, 19 November 2026`).
- Baca **hanya** bagian tanggal hari ini. Jangan mencampur aktivitas hari-hari sebelumnya.

### 2. Jika Entri Hari Ini Belum Ada atau Kosong
- **Dilarang mengarang.**
- Beri tahu user bahwa entri hari ini belum ada.
- Tawarkan draf rekonstruksi dari fakta percakapan sesi ini atau perubahan Git, lalu minta persetujuan.
- Setelah disetujui, tulis draf itu ke bagian paling bawah `CATATAN_HARIAN.md` sesuai format harian, baru lanjut membuat laporan.

### 3. Ubah Bullet Menjadi Narasi
Untuk setiap field, lakukan langkah berikut:
1. Kurasi dan kelompokkan bullet berdasarkan capaian fungsional dan tema besar (fitur publik, dashboard admin, arsitektur, spesifikasi, dan integrasi data). Abaikan detail mikro/boilerplate internal bila ada (seperti instalasi library dasar, setup shadcn, penyesuaian CSS kecil).
2. Susun urutan logis atau kronologis, lalu tulis sebagai paragraf. Gabungkan beberapa capaian yang berkaitan ke dalam satu kalimat majemuk.
3. Pakai kata penghubung: "Pada awal pekerjaan", "kemudian", "setelah itu", "karena", "sehingga", "agar", "selanjutnya", "sebagai penutup".
4. Tulis dengan bahasa Indonesia formal, kalimat aktif, sudut pandang pertama tanpa banyak kata "saya" (contoh: "Pekerjaan hari ini diawali dengan menginisialisasi repositori...").
5. Satu field terdiri dari 1 sampai 3 paragraf pendek.

### 4. Larangan Format di Dalam Laporan
Teks laporan akan ditempel ke formulir teks biasa, jadi:
- **Tanpa** bullet, tanda hubung di awal baris, atau penomoran di dalam isi field.
- **Tanpa** markdown: tidak ada bold, backtick, heading, atau tautan `[teks](url)`.
- Nama file dan perintah ditulis polos di dalam kalimat (contoh: file Welcome.tsx, perintah npm run build), tanpa backtick dan tanpa URL.
- Daftar panjang nama (misalnya belasan skill) diringkas menjadi kalimat dengan beberapa contoh dan jumlahnya, atau disebut utuh dipisah koma di dalam satu kalimat bila memang penting.
- Jangan menyalin bullet kata demi kata. Tulis ulang dengan kalimat sendiri.

### 5. Tiga Field Wajib (Minimal 500 Karakter Tiap Field)
1. **Uraian Aktivitas**: kronologi pekerjaan hari ini, dari awal sampai verifikasi akhir.
2. **Pembelajaran yang diperoleh**: wawasan arsitektur, domain PPID/kekarantinaan kesehatan, prinsip pengujian, atau pola rekayasa yang dipahami.
3. **Kendala yang dialami**: hambatan teknis, keterbatasan environment, atau tantangan integrasi beserta solusi atau mitigasinya.

Aturan isi:
- Semua isi harus bersumber dari fakta di `CATATAN_HARIAN.md`. Pembelajaran dan kendala boleh disimpulkan dari keputusan yang tercatat (misalnya migrasi tech stack karena batasan hosting, atau penghapusan kode agar kembali ke kondisi awal), tetapi **jangan menciptakan bug, error, atau kejadian yang tidak tercatat**.
- Jika catatan sama sekali tidak memuat dasar untuk kendala atau pembelajaran, tanyakan kepada user, jangan mengisi dengan teks kosong atau klise.
- Hitung karakter (termasuk spasi) tiap field. Kurang dari 500 berarti dielaborasi secara faktual dari pekerjaan nyata, tanpa filler.

### 6. Format Output
Sajikan dalam **satu blok kode** (` ```text `) agar cukup sekali Copy:

```text
=== LAPORAN HARIAN PEKERJAAN - PPID BBKK TANJUNG PRIOK ===
Hari/Tanggal: [Hari, DD Bulan YYYY]

1. Uraian Aktivitas:
[Paragraf narasi, minimal 500 karakter]

2. Pembelajaran yang diperoleh:
[Paragraf narasi, minimal 500 karakter]

3. Kendala yang dialami:
[Paragraf narasi, minimal 500 karakter]
==========================================================
```

Angka 1, 2, 3 hanya penanda ketiga field wajib, bukan daftar di dalam isi.

### 7. Contoh Transformasi

Bullet di catatan:
- Menginisialisasi repositori dan mengonfigurasi issue tracker lokal di `.scratch/`.
- Menjalankan migrasi tech stack dari Astro ke Laravel 11 + Inertia React demi kepatuhan hosting CWP tanpa Node.js.

Menjadi kalimat dalam laporan:
"Pekerjaan hari ini diawali dengan menginisialisasi repositori PPID BBKK Tanjung Priok dan mengonfigurasi issue tracker lokal berbasis Markdown pada direktori .scratch. Setelah fondasi proyek siap, tech stack dimigrasikan dari Astro ke Laravel 11 dengan Inertia React karena infrastruktur hosting CWP tidak mendukung daemon Node.js."

### 8. Penutup dan Footer
Di bawah blok kode, tampilkan statistik:

`Jumlah Karakter: Uraian Aktivitas ([N]) | Pembelajaran ([N]) | Kendala ([N])`

Lalu footer wajib:

```markdown
---
**Status Alur:** [Status saat ini]
**Rekomendasi Langkah Berikutnya:**
- [Rekomendasi langkah berikutnya]
```