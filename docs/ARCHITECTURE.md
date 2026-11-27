# Technical Architecture — Web Kelas Digital Yearbook

**Stack Utama:** Next.js 15+ (App Router, TypeScript) • Tailwind CSS v4 • Supabase (PostgreSQL, Auth, Storage) • Cloudflare Turnstile • Vercel

---

## 1. Struktur Direktori Proyek

```text
src/
├── app/
│   ├── layout.tsx                      # Load Google Fonts & metadata global
│   ├── globals.css                     # Tailwind v4 theme tokens & paper grain
│   ├── (public)/                       # Route group halaman publik (Navbar + Footer)
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # Beranda (/) — Server Component
│   │   ├── siswa/
│   │   │   └── page.tsx                # Profil Siswa (/siswa)
│   │   ├── galeri/
│   │   │   ├── page.tsx                # Daftar Album (/galeri)
│   │   │   └── [slug]/
│   │   │       └── page.tsx            # Isi Album & Lightbox (/galeri/[slug])
│   │   └── confess/
│   │       ├── page.tsx                # Confess Wall (/confess)
│   │       └── [id]/
│   │           └── page.tsx            # Detail Confess & Reply Thread
│   ├── admin/
│   │   ├── login/
│   │   │   └── page.tsx                # Login Admin (Supabase Auth)
│   │   └── (dashboard)/                # Route group terproteksi middleware
│   │       ├── layout.tsx              # Admin Sidebar + Auth check
│   │       ├── page.tsx                # Redirect ke /admin/siswa atau ringkasan
│   │       ├── siswa/page.tsx          # CRUD Siswa
│   │       ├── galeri/page.tsx         # CRUD Album & Multi-Upload Foto
│   │       ├── confess/page.tsx        # Moderasi Confess + Toggle Status
│   │       └── settings/page.tsx       # Edit Info Beranda
│   └── api/
│       └── confess/
│           ├── route.ts                # GET active confesses, POST create confess
│           └── [id]/
│               └── replies/
│                   └── route.ts        # POST create reply (with OP token check)
├── actions/                            # Next.js Server Actions khusus Admin (authenticated)
│   ├── auth.ts                         # signIn, signOut
│   ├── students.ts                     # createStudent, updateStudent, deleteStudent
│   ├── albums.ts                       # createAlbum, updateAlbum, deleteAlbum, addPhotos, deletePhoto
│   ├── confess-admin.ts                # deleteConfess, deleteReply, toggleConfessOpen
│   └── settings.ts                     # updateSiteSettings
├── components/
│   ├── layout/                         # PublicNavbar, PublicFooter, AdminSidebar
│   ├── home/                           # HeroSection, ClassInfoStrip, RecentAlbums
│   ├── students/                       # StudentGrid, StudentCard, StudentDetailModal
│   ├── gallery/                        # AlbumCard, MasonryGrid, LightboxModal
│   ├── confess/                        # ConfessCard, BurnCountdown, CreateConfessModal,
│   │                                   # ReplyList, DownloadCardModal
│   └── confess/templates/              # EditorialCardTemplate, ReceiptCardTemplate, LetterCardTemplate
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   # Browser Supabase client (anon key)
│   │   ├── server.ts                   # Server Component/Action client (SSR cookies)
│   │   └── service.ts                  # Service Role client (khusus Route Handlers publik terkontrol)
│   ├── security/
│   │   ├── turnstile.ts                # Verifikasi token Cloudflare Turnstile
│   │   ├── profanity.ts                # Filter kata kasar/SARA Indonesia & Inggris
│   │   ├── rate-limit.ts               # Cooldown 90 detik berbasis hash IP di PostgreSQL
│   │   └── op-token.ts                 # Generate & hash SHA-256 token OP
│   ├── media/
│   │   ├── compress.ts                 # Client-side WebP compression (browser-image-compression)
│   │   └── storage.ts                  # Helper upload & hapus file Supabase Storage
│   ├── export/
│   │   └── download-card.ts            # Wrapper html-to-image + font warm-up + download trigger
│   └── validations/
│       └── schemas.ts                  # Zod schemas untuk seluruh form & API payload
├── types/
│   └── database.ts                     # TypeScript types sesuai skema Supabase
└── middleware.ts                       # Refresh sesi Supabase Auth & proteksi /admin/*
```

---

## 2. Alur Keamanan & Autentikasi

### 2.1 Proteksi Dashboard Admin (`/admin/*`)
1. `middleware.ts` memanggil `supabase.auth.getUser()` pada setiap request ke `/admin/:path*` (kecuali `/admin/login`).
2. Jika tidak ada user valid, redirect permanen ke `/admin/login`.
3. Setiap **Server Action** di `src/actions/*` wajib memverifikasi ulang `const { data: { user } } = await supabase.auth.getUser(); if (!user) throw new Error('Unauthorized');` sebagai pertahanan lapis kedua (*defense in depth*).
4. **Akun Admin:** Dikelola langsung via Supabase Dashboard → Authentication → Users → Add User. Tidak ada endpoint atau halaman `/register`.

### 2.2 Mengapa Insert Confess Lewat Route Handler (Service Role)?
- Publik **tidak diberi izin `INSERT` langsung** melalui anon key RLS pada tabel `confesses` dan `replies`.
- Tujuannya agar siapapun tidak bisa melewati (*bypass*) Cloudflare Turnstile, filter kata kasar, cek `is_confess_open`, atau rate-limit dengan menembak REST API Supabase secara langsung.
- Seluruh pengiriman publik wajib lewat `POST /api/confess` dan `POST /api/confess/[id]/replies` yang memvalidasi semuanya di server sebelum menulis memakai `service.ts`.

---

## 3. Kontrak API Publik

### 3.1 `POST /api/confess`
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
- Validasi Zod: `to_name` (1–50 karakter), `message` (3–400 karakter).

**Urutan Eksekusi Server:**
1. Parse & validasi body via Zod → gagal: `400`.
2. Cek `site_settings.is_confess_open` → jika `false`: `403 { error: "Pengiriman confess sedang ditutup sementara oleh admin." }`.
3. Verifikasi `turnstile_token` ke `https://challenges.cloudflare.com/turnstile/v0/siteverify` → gagal: `400`.
4. Cek *rate limit* (`confess_rate_limits`) menggunakan `SHA-256(ip + RATE_LIMIT_SALT)` → jika kurang dari 90 detik sejak pengiriman terakhir: `429 { error: "...", retry_after: <detik> }`.
5. Jalankan `containsProfanity(to_name)` & `containsProfanity(message)` → jika melanggar: `400 { error: "Pesan mengandung kata yang tidak diizinkan." }`.
6. Generate `op_token` (32 byte random hex) dan simpan `SHA-256(op_token + OP_TOKEN_SALT)` ke kolom `op_token_hash`. Hitung `expires_at` (`NOW() + 6h` atau `24h`, atau `NULL`).
7. Insert ke tabel `confesses`, catat timestamp ke `confess_rate_limits`, lalu kembalikan response.

**Response `201 Created`:**
```json
{
  "id": "uuid-confess",
  "op_token": "raw-random-token-disimpan-di-localStorage",
  "expires_at": "2026-11-28T09:47:00.000Z"
}
```

### 3.2 `POST /api/confess/[id]/replies`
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
1. Validasi Zod (`message`: 1–250 karakter) & cek `is_confess_open` (`403` jika tutup).
2. Verifikasi Turnstile & rate limit (jeda 30–60 detik untuk reply).
3. Filter kata kasar (`400`).
4. Ambil baris confess dari DB:
   - Jika tidak ditemukan: `404`.
   - Jika `expires_at !== null && new Date(expires_at) <= new Date()`: `410 { error: "Confess ini sudah hangus." }`.
5. Jika client mengirim `op_token`, hitung hash-nya dan bandingkan dengan `confess.op_token_hash` menggunakan `crypto.timingSafeEqual` → set `is_op = true/false`.
6. Insert ke tabel `replies` dan kembalikan data reply baru (`201`).

---

## 4. Pipeline Kompresi & Upload Media (Client-Side WebP)

Digunakan di `/admin/siswa` (single upload) dan `/admin/galeri` (multi-upload):

1. **Validasi Awal:** Hanya terima `image/jpeg`, `image/png`, `image/webp`. Tolak file > 20 MB sebelum diproses.
2. **Kompresi di Browser (`browser-image-compression`):**
   ```ts
   const options = {
     maxSizeMB: 0.3,          // Target maksimal ~300 KB
     maxWidthOrHeight: 1600,  // Tajam di layar HP & laptop, hemat storage
     useWebWorker: true,
     fileType: 'image/webp',
     initialQuality: 0.82,
   };
   ```
3. **Ekstraksi Dimensi:** Baca `width` & `height` gambar terkompresi via `createImageBitmap` (untuk membantu layout *masonry* tanpa *layout shift*).
4. **Upload ke Supabase Storage:** Upload ke bucket `class-media` dengan path terstruktur:
   - Hero: `site/hero-<timestamp>.webp`
   - Siswa: `students/<student_id>-formal-<ts>.webp` & `students/<student_id>-candid-<ts>.webp`
   - Album: `albums/<album_id>/<uuid>.webp`
5. **Multi-Upload Concurrency:** Proses antrean 3 file sekaligus (*concurrency limit = 3*) agar browser tidak lag; setiap item memiliki state `queued | compressing | uploading | done | error` lengkap dengan tombol `Retry`.
6. **Pembersihan Storage:** Saat admin menghapus foto atau mengganti foto siswa, Server Action menghapus objek lama dari bucket `class-media` agar storage tidak menumpuk *orphan files*.

---

## 5. Pipeline Export Download Card (`html-to-image`)

- Gunakan `toPng` dari library `html-to-image`.
- Sebelum memanggil `toPng`, tunggu `await document.fonts.ready` agar seluruh font Google (`Instrument Serif`, `Plus Jakarta Sans`, `Caveat`, `JetBrains Mono`) sudah terunduh sempurna.
- Untuk mencegah bug blank render pada Safari iOS, jalankan pemanasan (*warm-up call*) 1x sebelum menangkap dataURL final, dengan opsi `{ pixelRatio: 2, cacheBust: true, skipFonts: false }`.
- Batasi pilihan balasan di UI maksimal **3 item** agar tinggi teks tidak pernah keluar dari kanvas `540×960` (9:16) maupun `540×540` (1:1). Untuk rasio `1:1`, jika pesan panjang + 3 balasan, otomatis terapkan skala tipografi *compact* atau potong (*truncate*) balasan per baris dengan rapi.

---

## 6. Variabel Environment (`.env.local`)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...           # SERVER ONLY — Jangan pernah pakai prefix NEXT_PUBLIC

# Cloudflare Turnstile
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAA...
TURNSTILE_SECRET_KEY=0x4AAA...             # SERVER ONLY

# Security Salts (generate acak 32+ karakter)
OP_TOKEN_SALT=ganti-dengan-random-string-panjang
RATE_LIMIT_SALT=ganti-dengan-random-string-panjang-lainnya

# Site URL (untuk Open Graph metadata)
NEXT_PUBLIC_SITE_URL=https://kelas-kita.vercel.app
```

---

## 7. Caching & Revalidasi

- Halaman `/`, `/siswa`, dan `/galeri` memanfaatkan caching Next.js + `revalidatePath(...)` yang langsung dipicu setiap kali Admin mengubah data lewat Server Actions di `src/actions/*`.
- Halaman `/confess` dan `/confess/[id]` menggunakan data dinamis (`export const dynamic = 'force-dynamic'`) agar status pesan baru dan pesan *Burn* yang kedaluwarsa selalu akurat real-time.
