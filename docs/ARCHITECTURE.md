# Technical Architecture - CleverZie Digital Yearbook

**Stack Terkunci:** Next.js 15 (`^15.3.0`, App Router, TypeScript) • React 19 • Tailwind CSS v4 • Supabase (`@supabase/supabase-js`, `@supabase/ssr`) • `@phosphor-icons/react` • Cloudflare Turnstile • Vercel

---

## 1. Struktur Direktori Proyek

```text
next.config.ts                          # Konfigurasi remotePatterns Supabase Storage
vitest.config.ts                        # Konfigurasi unit & integration test
src/
├── app/
│   ├── layout.tsx                      # Load 3 Google Fonts (Newsreader, Plus Jakarta Sans, JetBrains Mono)
│   ├── globals.css                     # CSS custom tokens (:root + @theme inline) & reduced-motion rules
│   ├── (public)/                       # Route group halaman publik (PublicNavbar + PublicFooter + PaperGrain)
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # Beranda (/) - Server Component
│   │   ├── siswa/
│   │   │   └── page.tsx                # Profil Siswa (/siswa)
│   │   ├── galeri/
│   │   │   ├── page.tsx                # Daftar Album (/galeri)
│   │   │   └── [slug]/
│   │   │       └── page.tsx            # Isi Album & Balanced Masonry (/galeri/[slug]) - async params
│   │   └── confess/
│   │       ├── page.tsx                # Confess Wall (/confess) - force-dynamic
│   │       └── [id]/
│   │           └── page.tsx            # Detail Confess & Reply Thread - async params
│   ├── admin/
│   │   ├── login/
│   │   │   └── page.tsx                # Login Admin (Supabase Auth)
│   │   └── (dashboard)/                # Route group terproteksi middleware + server check
│   │       ├── layout.tsx              # AdminSidebar + verifikasi getUser()
│   │       ├── page.tsx                # Redirect ke /admin/siswa
│   │       ├── siswa/page.tsx          # CRUD Siswa + Single WebP Upload
│   │       ├── galeri/page.tsx         # CRUD Album & Multi-Upload Queue (concurrency 3)
│   │       ├── confess/page.tsx        # Moderasi Confess + Toggle is_confess_open
│   │       └── settings/page.tsx       # Edit Info Beranda & Hero Photo
│   └── api/
│       └── confess/
│           ├── route.ts                # GET active confesses (via public_confesses), POST create confess
│           └── [id]/
│               └── replies/
│                   └── route.ts        # POST create reply (async params + Burn 410 guard + OP check)
├── actions/                            # Next.js Server Actions khusus Admin (authenticated)
│   ├── auth.ts                         # signInAdmin, signOutAdmin
│   ├── students.ts                     # createStudent, updateStudent, deleteStudent
│   ├── albums.ts                       # createAlbum, updateAlbum, deleteAlbum, addPhotos, deletePhoto
│   ├── confess-admin.ts                # deleteConfess, deleteReply, toggleConfessOpen
│   └── settings.ts                     # updateSiteSettings
├── components/
│   ├── layout/                         # PublicNavbar, PublicFooter, PaperGrainOverlay, AdminSidebar
│   ├── home/                           # StageSplitHero, ColophonLedger, FeaturedAlbums, ConfessBand
│   ├── students/                       # StudentGrid, StudentCard, StudentDetailModal, student-helpers.ts
│   ├── gallery/                        # AlbumCard, GalleryFilter, BalancedMasonry, LightboxModal, gallery-helpers.ts
│   ├── confess/                        # ConfessCard, BurnCountdown, CreateConfessModal,
│   │                                   # ReplySection, DownloadCardModal
│   ├── confess/templates/              # EditorialCardTemplate, ReceiptCardTemplate, LetterCardTemplate
│   └── admin/                          # StudentFormModal, AlbumManager, MultiUploadQueue, ConfessModerator
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   # Browser Supabase client (anon key)
│   │   ├── server.ts                   # Server Component/Action client (SSR async cookies())
│   │   └── service.ts                  # Service Role client (khusus Route Handlers publik terkontrol)
│   ├── security/
│   │   ├── admin-guard.ts              # Pure helper proteksi rute /admin/*
│   │   ├── turnstile.ts                # Verifikasi token Cloudflare Turnstile (Managed/Invisible)
│   │   ├── profanity.ts                # Normalisasi leetspeak/simbol & filter kata kasar/SARA
│   │   ├── client-cookie.ts            # Baca/buat signed httpOnly cookie 'cz_cid' (HMAC-SHA256)
│   │   ├── rate-limit.ts               # Hybrid Rate-Limit (device bucket + IP burst bucket di PostgreSQL)
│   │   ├── op-token.ts                 # Generate & timingSafeEqual hash SHA-256 token OP
│   │   └── burn-logic.ts               # Kalkulasi expires_at & pengecekan kedaluwarsa 410 Gone
│   ├── media/
│   │   ├── media-helpers.ts            # Validasi ukuran/MIME, slugify, path builder
│   │   ├── compress.ts                 # Client-side WebP compression (browser-image-compression)
│   │   ├── upload-queue.ts             # Concurrency-limited runner (limit 3) + partial retry state
│   │   └── storage.ts                  # Helper upload & hapus objek lama di bucket class-media
│   ├── export/
│   │   ├── card-helpers.ts             # Pembatas maks. 3 balasan & skala font adaptif 9:16 vs 1:1
│   │   └── download-card.ts            # Wrapper html-to-image + document.fonts.ready + warm-up render
│   └── validations/
│       └── schemas.ts                  # Zod schemas untuk seluruh form Admin & API payload
├── types/
│   └── database.ts                     # TypeScript interfaces selaras skema PostgreSQL
└── middleware.ts                       # Refresh sesi Supabase Auth & redirect /admin/* ke /admin/login
```

---

## 2. Kontrak Penting Next.js 15 & Konfigurasi Media

1. **Async Dynamic APIs (Wajib di Next.js 15):**
   - `cookies()` dan `headers()` dari `next/headers` bersifat *asynchronous* (`const cookieStore = await cookies()`).
   - `params` dan `searchParams` di seluruh `page.tsx` dinamis (`/galeri/[slug]`, `/confess/[id]`) maupun Route Handler (`/api/confess/[id]/replies/route.ts`) wajib bertipe `Promise`:
     ```ts
     export async function POST(
       request: Request,
       { params }: { params: Promise<{ id: string }> }
     ) {
       const { id } = await params;
       // ...
     }
     ```
2. **Konfigurasi `next.config.ts` untuk `next/image`:**
   Agar komponen `<Image>` bisa mengoptimasi foto dari Supabase Storage tanpa runtime error, daftarkan pola domain di `next.config.ts`:
   ```ts
   import type { NextConfig } from 'next';

   const nextConfig: NextConfig = {
     images: {
       remotePatterns: [
         {
           protocol: 'https',
           hostname: '*.supabase.co',
           pathname: '/storage/v1/object/public/class-media/**',
         },
       ],
     },
   };

   export default nextConfig;
   ```

---

## 3. Alur Keamanan, Privasi Kolom & Hybrid Rate-Limit

### 3.1 Proteksi Dashboard Admin (`/admin/*`)
1. `src/middleware.ts` memanggil `supabase.auth.getUser()` pada setiap request ke `/admin/:path*` (kecuali `/admin/login`) dan mengalihkan sesi kosong ke `/admin/login`.
2. Setiap **Server Action** di `src/actions/*` memanggil ulang `requireAdminUser()` (`supabase.auth.getUser()`) sebelum menjalankan query mutasi sebagai pertahanan lapis kedua (*defense in depth*).
3. Akun multi-admin dikelola langsung lewat **Supabase Dashboard -> Authentication -> Users -> Add User** (tanpa rute registrasi publik).

### 3.2 Isolasi `op_token_hash` & Jalur Tulis Confess
- Publik (`anon`) **tidak diberi izin `INSERT`** pada `confesses` maupun `replies`, serta **dicabut hak `SELECT` pada kolom `op_token_hash`** di level PostgreSQL (`REVOKE SELECT (op_token_hash) ON public.confesses FROM anon, authenticated`).
- Semua pembacaan daftar confess publik mengambil data dari view `public.public_confesses` (`WITH (security_invoker = true)`), sedangkan penulisan wajib melewati Route Handler yang memakai `createServiceSupabaseClient()`.

### 3.3 Hybrid Rate-Limit (Solusi Satu Wi-Fi Sekolah / Hotspot Bersama)
Di lingkungan kelas, puluhan siswa sering memakai 1 IP publik yang sama (Wi-Fi sekolah atau hotspot teman). Agar 1 pengirim tidak memblokir satu kelas namun bot spam tetap tertahan:
1. **Signed Device Cookie (`cz_cid`):** Saat pengunjung mengirim confess/reply, server memeriksa cookie `httpOnly; Secure; SameSite=Lax` bernama `cz_cid` yang ditandatangani dengan `HMAC-SHA256(uuid, RATE_LIMIT_SALT)`. Jika belum ada atau tanda tangan tidak valid, server membuat ID baru dan memasang cookie pada response.
2. **Dua Ember Pemeriksaan di Tabel `confess_rate_limits`:**
   - **Ember Perangkat (`dev:<sha256>`):** Maksimal **1 confess per 90 detik** dan **1 reply per 25 detik** per browser.
   - **Ember IP Burst (`ip:<sha256>`):** Maksimal **10 confess per 90 detik** dan **20 reply per 60 detik** per alamat IP publik (mencegah serangan skrip tanpa cookie, sekaligus memberi ruang lega bagi siswa sekelas yang mengirim bersamaan).

---

## 4. Kontrak API Publik

### 4.1 `POST /api/confess`
Membuat pesan confess baru.

**Request Body (JSON):**
```json
{
  "to_name": "Anak Pojok Belakang",
  "message": "Makasih udah selalu jadi penyedia hotspot tiap jam pelajaran.",
  "burn_duration": "24h",
  "turnstile_token": "<token-dari-widget>"
}
```
- `burn_duration`: `"none" | "6h" | "24h"`.
- Validasi Zod: `to_name` (1-50 karakter, otomatis trim), `message` (3-400 karakter, otomatis trim).

**Urutan Eksekusi Server:**
1. Validasi payload via Zod -> gagal: `400`.
2. Cek `site_settings.is_confess_open` -> jika `false`: `403 { error: "Pengiriman confess sedang ditutup sementara oleh admin." }`.
3. Verifikasi `turnstile_token` ke `https://challenges.cloudflare.com/turnstile/v0/siteverify` (mendukung kunci testing resmi Cloudflare saat development lokal) -> gagal: `400`.
4. Cek **Hybrid Rate-Limit** (`dev:` 90 detik & `ip:` maks. 10 / 90 detik) -> jika melanggar: `429 { error: "Tunggu sebentar sebelum mengirim lagi.", retry_after: <detik> }`.
5. Jalankan `containsProfanity(to_name)` & `containsProfanity(message)` -> jika melanggar: `400 { error: "Pesan mengandung kata yang tidak diizinkan." }`.
6. Generate `op_token` (32 byte random hex) dan simpan `SHA-256(op_token + OP_TOKEN_SALT)` ke `op_token_hash`. Hitung `expires_at` (`null`, `+6h`, atau `+24h`).
7. Insert ke `public.confesses`, catat hit ke `confess_rate_limits`, pasang cookie `cz_cid` bila baru, dan kembalikan `201 Created`:
```json
{
  "id": "uuid-confess",
  "op_token": "raw-random-token-disimpan-di-localStorage",
  "expires_at": "2026-11-28T09:47:00.000Z"
}
```

### 4.2 `POST /api/confess/[id]/replies`
Menambahkan balasan pada thread confess.

**Request Body (JSON):**
```json
{
  "message": "Sama-sama bro, kuota masih aman.",
  "turnstile_token": "<token-dari-widget>",
  "op_token": "<opsional-dari-localStorage-client>"
}
```

**Urutan Eksekusi Server:**
1. Ambil `{ id } = await params`, validasi UUID & body Zod (`message`: 1-250 karakter).
2. Cek `site_settings.is_confess_open` (`403` jika tutup).
3. Verifikasi Turnstile (mode *Invisible/Managed*, widget di-reset otomatis setelah kirim) & Hybrid Rate-Limit (`dev:` 25 detik, `ip:` maks. 20 / 60 detik).
4. Filter kata kasar (`400`).
5. Ambil baris confess (`id, expires_at, op_token_hash`) via Service Role:
   - Jika tidak ditemukan: `404`.
   - Jika `isConfessExpired(confess.expires_at)`: `410 { error: "Pesan confess ini sudah hangus." }`.
6. Jika `op_token` dikirim, verifikasi dengan `verifyOpToken(op_token, confess.op_token_hash)` menggunakan `crypto.timingSafeEqual` -> set `is_op`.
7. Insert ke `public.replies`, catat hit rate-limit, kembalikan data reply baru (`201`, tanpa pernah menyertakan `op_token_hash`).

---

## 5. Pipeline Kompresi Media & Export Kartu PNG

### 5.1 Client-Side WebP Multi-Upload (`/admin`)
1. **Validasi Awal:** Terima hanya `image/jpeg`, `image/png`, `image/webp` dengan ukuran `< 20 MB`.
2. **Kompresi Browser (`browser-image-compression`):** `maxSizeMB: 0.3`, `maxWidthOrHeight: 1600`, `fileType: 'image/webp'`, `initialQuality: 0.82`, `useWebWorker: true`.
3. **Dimensi Gambar:** Ekstrak `width` & `height` hasil kompresi agar grid album bebas *layout shift* (`CLS < 0.1`).
4. **Antrean Terukur (`upload-queue.ts`):** Jalankan maksimal **3 proses paralel**, dengan status per item (`queued | compressing | uploading | done | error`) dan fitur `retryFailed()` yang hanya mengulang item berstatus `error`.
5. **Pembersihan Storage:** Saat foto siswa diganti atau foto/album dihapus, Server Action menghapus file terkait di bucket `class-media` agar kuota 1 GB bersih dari file yatim.

### 5.2 Export Download Card (`html-to-image`)
- Tunggu `await document.fonts.ready` (hanya 3 font proyek sehingga pemuatan ringan).
- Panggil `toPng(node, { pixelRatio: 2, cacheBust: true })` sebanyak **1x untuk pemanasan (*warm-up*)** guna memastikan Safari iOS telah mem-buffer font di kanvas SVG, lalu panggil kedua kalinya untuk mengunduh berkas `.png` final (`1080x1920` atau `1080x1080`).

---

## 6. Variabel Environment (`.env.example`)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...           # SERVER ONLY - Jangan pernah pakai prefix NEXT_PUBLIC

# Cloudflare Turnstile (Gunakan dummy key 1x00000000000000000000AA untuk local dev/test)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA

# Security Salts (generate string acak >= 32 karakter)
OP_TOKEN_SALT=ganti-dengan-random-string-minimal-32-karakter
RATE_LIMIT_SALT=ganti-dengan-random-string-lain-minimal-32-karakter

# Site URL (untuk Open Graph metadata)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 7. Strategi Caching & Operasional Supabase Free Tier

- Halaman `/`, `/siswa`, dan `/galeri` di-render di server dan di-revalidasi instan (`revalidatePath`) setiap kali Admin menyimpan perubahan melalui Server Actions.
- Halaman `/confess` dan `/confess/[id]` memakai `export const dynamic = 'force-dynamic'` agar hitungan mundur dan status hangus selalu akurat ke detik berjalan.
- **Catatan Supabase Free Tier:** RLS dan query server menyaring `expires_at IS NULL OR expires_at > NOW()` secara *real-time* (sehingga pesan hangus langsung hilang tepat waktu walau jadwal `pg_cron` belum berdetak). `pg_cron` bertugas sebagai pembersih baris kadaluwarsa berkala di database.
