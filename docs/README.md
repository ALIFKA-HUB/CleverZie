# Dokumentasi Proyek — Web Kelas Digital Yearbook & Confess Hub

Paket dokumentasi ini berisi seluruh spesifikasi produk, desain visual, arsitektur teknis, skema database, dan rencana implementasi bertahap untuk membangun website kelas berbasis **Next.js (App Router) + Tailwind CSS + Supabase**.

## Daftar Dokumen & Urutan Baca

| File | Fokus Utama | Kapan Dibaca |
| :--- | :--- | :--- |
| `PRD.md` | Visi produk, daftar fitur publik & admin, batasan scope, edge case, dan kriteria penerimaan. | Baca pertama kali untuk menyamakan pemahaman tujuan & aturan main. |
| `DESIGN.md` | Sistem desain **Warm Editorial Scrapbook**, palet warna, tipografi, interaksi halaman, dan spek 3 template Download Card. | Baca sebelum mulai styling, bikin komponen UI, atau export PNG. |
| `ARCHITECTURE.md` | Struktur folder Next.js, kontrak API, proteksi Turnstile, pipeline kompresi WebP, dan variabel environment. | Baca sebelum setup repo, route handler, dan integrasi Supabase. |
| `DATABASE.md` | Skema SQL siap pakai (PostgreSQL/Supabase), RLS Policies, Storage Bucket, dan `pg_cron` auto-delete. | Jalankan langsung di Supabase SQL Editor saat setup backend. |
| `TASKS.md` | Rencana implementasi bertahap (TDD & bite-sized tasks) dengan kontrak interface dan review focus. | Gunakan sebagai checklist pengerjaan dari awal sampai deploy. |

## Ringkasan Keputusan Terkunci (Locked Decisions)

1. **Akses Publik Penuh:** Tidak ada gerbang passcode. Seluruh halaman publik (`/`, `/siswa`, `/galeri`, `/confess`) dapat diakses bebas oleh teman kelas maupun pengunjung luar.
2. **Identitas Visual:** **Warm Editorial Scrapbook** — layout bersih dan terstruktur ala majalah/buku tahunan modern, dipadukan warna kertas hangat, aksen polaroid miring, tulisan tangan, dan detail analog.
3. **Tech Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage).
4. **Media Pipeline:** Kompresi gambar otomatis di browser admin (*client-side*) menjadi `.webp` (maks. sisi terpanjang 1600px, target 150–300 KB) sebelum diunggah ke Supabase Storage.
5. **Moderasi Confess Publik:** Langsung tayang (*publish immediately*), diproteksi oleh Cloudflare Turnstile, filter kata kasar di server, cooldown kirim 90 detik, tombol darurat *Tutup Confess* di admin, serta fitur *Burn After Reading* dengan auto-delete database.
6. **Sistem Admin (`/admin`):** Multi-admin dengan hak akses setara menggunakan Supabase Auth. Akun admin dibuat manual melalui Supabase Dashboard (tidak ada halaman `/register` publik).
