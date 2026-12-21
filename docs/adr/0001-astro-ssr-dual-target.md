# Migrasi ke Fullstack Astro SSR Dual-Target (Vercel & Node.js)

Untuk menggantikan monolith Laravel (`vercel-php`) sambil mempertahankan kompatibilitas deploy di Vercel maupun control panel hosting dengan Node.js dan MySQL/TiDB eksisting, aplikasi dimigrasikan ke Fullstack Astro SSR (`output: 'server'`) dengan React Islands (`shadcn/ui`) dan Drizzle ORM (`mysql2`). Adapter build dikendalikan lewat environment variable `DEPLOY_TARGET` (`@astrojs/vercel` secara default, `@astrojs/node` mode `standalone` untuk control panel), memakai stateless encrypted cookie (`jose`) dengan verifikasi hash `$2y$` (`bcryptjs`), rate limit berbasis `audit_logs`, serta pure-JS Excel/PDF generator (`exceljs` + `pdfmake`/`pdfkit`) tanpa ketergantungan Chromium atau Redis.

## Considered Options

- **Astro Static + PHP API terpisah**: ditolak karena memecah codebase menjadi dua stack berbeda (TS/Astro + PHP) dan tidak memenuhi target fullstack Astro standar.
- **Puppeteer + `@sparticuz/chromium` untuk PDF SPJ**: ditolak karena ukuran bundle besar, cold start lambat di Vercel Serverless, dan rentan gagal di shared hosting.
- **Pindah ke Postgres/Neon**: ditolak agar skema dan data produksi MySQL/TiDB (`cert/cacert.pem` SSL) tetap terpakai langsung tanpa migrasi data.

## Consequences

- Deployment ke control panel non-Vercel mensyaratkan ketersediaan runtime Node.js (mis. cPanel *Setup Node.js App*, Passenger, atau PM2); shared hosting PHP murni tanpa Node.js tidak didukung.
- Seluruh aset gambar dinamis (tanda tangan dan swafoto) tetap disimpan sebagai Base64 data URI di database agar berjalan identik di filesystem read-only Vercel maupun server Node.js.
