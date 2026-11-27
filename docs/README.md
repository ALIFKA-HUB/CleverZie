# Dokumentasi Proyek - CleverZie (Digital Yearbook & Confess Hub)

Paket dokumentasi ini berisi seluruh spesifikasi produk, sistem desain anti-slop, arsitektur teknis, skema database, dan rencana implementasi bertahap untuk membangun website kelas **XII PPLG - RPL 1 (Cleverzie)** berbasis **Next.js 15 (App Router) + Tailwind CSS v4 + Supabase**.

## Daftar Dokumen & Urutan Baca

| File | Fokus Utama | Kapan Dibaca |
| :--- | :--- | :--- |
| `PRD.md` | Visi produk, daftar fitur publik & admin, batasan scope, edge case Wi-Fi sekolah, dan kriteria penerimaan. | Baca pertama kali untuk menyamakan pemahaman tujuan & aturan main. |
| `DESIGN.md` | Sistem desain **Refined Warm Yearbook** (lulus audit *Hallmark* & *Design-Taste*), token warna WCAG AA, 3 font terkunci, Stage Split Hero, dan spek 3 template Download Card. | Baca sebelum mulai styling, bikin komponen UI, atau export PNG. |
| `ARCHITECTURE.md` | Struktur folder Next.js 15, kontrak async `params`, `next.config.ts`, Hybrid Rate-Limit (cookie + IP burst), Turnstile Invisible/Managed, dan pipeline WebP. | Baca sebelum setup proyek, route handler, dan integrasi Supabase. |
| `DATABASE.md` | Skema SQL siap pakai (PostgreSQL/Supabase), proteksi kolom `op_token_hash`, RLS Policies, Storage Bucket, `pg_cron`, dan seed data sampel terstruktur. | Jalankan langsung di Supabase SQL Editor saat setup backend. |
| `TASKS.md` | Rencana implementasi 12 task bertahap (TDD & *bite-sized tasks*) dengan kontrak interface, cuplikan test, dan verifikasi terukur. | Gunakan sebagai panduan eksekusi dari awal sampai deploy. |

## Ringkasan Keputusan Terkunci (Locked Decisions)

1. **Akses Publik Penuh:** Tidak ada gerbang passcode. Seluruh halaman publik (`/`, `/siswa`, `/galeri`, `/confess`) dapat diakses bebas oleh teman kelas maupun pengunjung luar.
2. **Identitas Visual (Refined Warm Yearbook):** Layout editorial buku tahunan dengan palet kertas katun hangat (`#F4EFE6`), permukaan polaroid off-white (`#FAF7F2`), satu aksen terkunci **Archival Vermilion (`#B83822`)**, 3 font (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`), ikon tunggal `@phosphor-icons/react`, serta bebas *AI-slop tells* (tanpa `Instrument Serif`, tanpa *tracked-caps eyebrow*, tanpa rantai titik tengah, dan **nol karakter em-dash** di seluruh UI).
3. **Tech Stack:** Next.js 15 (App Router, TypeScript) + Tailwind CSS v4 + Supabase (PostgreSQL, Auth, Storage) + Cloudflare Turnstile.
4. **Media Pipeline:** Kompresi gambar otomatis di browser admin (*client-side*) menjadi `.webp` (maks. sisi terpanjang 1600px, target <= 300 KB) sebelum diunggah ke Supabase Storage bucket `class-media`.
5. **Keamanan & Moderasi Confess Ramah Wi-Fi Kelas:** Langsung tayang (*publish immediately*), insert wajib via Route Handler (`Service Role`), kolom `op_token_hash` dikunci ketat di level PostgreSQL (`REVOKE SELECT`), Turnstile mode *Managed/Invisible*, serta **Hybrid Rate-Limit** (cooldown personal 90 detik via signed `httpOnly` cookie + kuota burst per-IP) agar 34 siswa di satu Wi-Fi sekolah/hotspot tidak saling memblokir.
6. **Sistem Admin (`/admin`) & Material Awal:** Multi-admin setara menggunakan Supabase Auth (akun dibuat manual di Supabase Dashboard, tanpa halaman `/register` publik), dilengkapi seed sampel terstruktur + slot foto *stand-in* yang langsung bisa diganti lewat `/admin`.
