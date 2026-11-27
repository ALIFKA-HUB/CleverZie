# Web Kelas Digital Yearbook — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun website kelas 100% publik bergaya *Warm Editorial Scrapbook* (Beranda, Profil Siswa formal vs aib, Galeri & Album, Confess Wall dengan Burn After Reading + Reply OP + Download Card 3 template) beserta Dashboard Multi-Admin berbasis Next.js App Router dan Supabase.

**Architecture:** Aplikasi Next.js App Router (TypeScript + Tailwind CSS v4) terhubung ke Supabase (PostgreSQL, Auth, Storage). Seluruh halaman baca publik memakai SSR/Server Components dengan RLS read-only, aksi admin memakai Server Actions terautentikasi + kompresi WebP di browser, dan pengiriman confess/reply publik melalui Route Handlers memakai Service Role dengan validasi Cloudflare Turnstile, profanity filter, dan rate limiter.

**Tech Stack:** Next.js 15+ (App Router, TypeScript), Tailwind CSS v4, `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `browser-image-compression`, `html-to-image`, `lucide-react`, `vitest`, `@testing-library/react`.

**Spec:** `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`

## Global Constraints

- Akses publik penuh tanpa gerbang passcode di `/`, `/siswa`, `/galeri`, dan `/confess`.
- Tidak ada halaman `/register` publik; akun multi-admin dibuat manual dari Supabase Dashboard.
- Seluruh upload gambar dari `/admin` wajib dikompresi di client menjadi `.webp` (`maxWidthOrHeight: 1600`, `maxSizeMB: 0.3`) sebelum diunggah ke bucket `class-media`.
- Palet warna dan tipografi publik wajib menggunakan token *Warm Editorial Scrapbook* (`#F6F2EA`, `#FFFDF9`, `#231F1D`, `#C86D51`, `#5E7461`, `#C94A38`; font `Instrument Serif`, `Plus Jakarta Sans`, `Caveat`, `JetBrains Mono`).
- `op_token_hash` tidak pernah boleh dikembalikan ke response/HTML publik; query confess aktif selalu memfilter `expires_at IS NULL OR expires_at > NOW()`.
- Download Card mendukung rasio `9:16` (`1080×1920`) dan `1:1` (`1080×1080`), 3 template (*Editorial Quote*, *Struk Belanja*, *Kertas Surat*), dan pemilihan 0–3 balasan.

## Review Focus

1. **Expired Burn Confess Race Condition:** Confess *Burn* kedaluwarsa 1 detik sebelum user menekan tombol kirim reply → API `POST /api/confess/[id]/replies` wajib mengembalikan `410 Gone` dan tidak menyisipkan reply yatim (*orphan*).
2. **Profanity Filter Bypass via Variasi Karakter:** Input mengandung huruf besar/kecil campuran atau spasi/tanda baca berlebihan di kata terlarang → filter normalisasi teks tetap menangkap dan menolak dengan `400`.
3. **Confess Ditutup Saat Form Terbuka:** Admin mematikan `is_confess_open` sementara pengunjung sedang mengisi modal confess → `POST /api/confess` dan `POST /api/confess/[id]/replies` menolak dengan `403` dan pesan ramah.
4. **Missing Candid Photo & Optional Fields pada Siswa:** Siswa belum memiliki `candid_photo_url` atau `social_links_json` kosong → `StudentCard` fallback rapi ke `formal_photo_url` tanpa broken image dan modal tetap valid.
5. **Overflow Teks & Batas Balasan pada Download Card:** User mencoba memilih > 3 balasan atau mengirim confess 400 karakter ke template `1:1` → state selector menolak item ke-4 dan ukuran tipografi menyesuaikan otomatis agar tidak terpotong.

---

### Task 1: Project Scaffolding, Theme Tokens & Supabase Clients

**Files:**
- Create: `package.json`, `vitest.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`
- Create: `src/types/database.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/service.ts`
- Create: `src/middleware.ts`, `.env.example`
- Test: `tests/middleware.test.ts`

**Interfaces:**
- Consumes: Environment variables dari `docs/ARCHITECTURE.md` bagian 6.
- Produces:
  - `createBrowserSupabaseClient()` di `src/lib/supabase/client.ts`
  - `createServerSupabaseClient()` di `src/lib/supabase/server.ts`
  - `createServiceSupabaseClient()` di `src/lib/supabase/service.ts`
  - TypeScript interfaces `SiteSettings`, `Student`, `Album`, `Photo`, `PublicConfess`, `Reply` di `src/types/database.ts`

- [ ] **Step 1: Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS) dan pasang dependensi inti**

Run: `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"` lalu `npm install @supabase/supabase-js @supabase/ssr zod browser-image-compression html-to-image lucide-react && npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom`  
Expected: Proyek terinisialisasi tanpa error dan `vitest` siap dijalankan.

- [ ] **Step 2: Tulis unit test untuk guard rute admin di `tests/middleware.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { shouldRedirectToAdminLogin } from '@/lib/security/admin-guard';

describe('admin route guard', () => {
  it('redirects unauthenticated requests on /admin/siswa', () => {
    expect(shouldRedirectToAdminLogin('/admin/siswa', false)).toBe(true);
  });

  it('allows unauthenticated access to /admin/login and public pages', () => {
    expect(shouldRedirectToAdminLogin('/admin/login', false)).toBe(false);
    expect(shouldRedirectToAdminLogin('/confess', false)).toBe(false);
  });

  it('allows authenticated admin on /admin/galeri', () => {
    expect(shouldRedirectToAdminLogin('/admin/galeri', true)).toBe(false);
  });
});
```

- [ ] **Step 3: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/middleware.test.ts`  
Expected: FAIL karena modul `admin-guard` belum ada.

- [ ] **Step 4: Implementasikan `shouldRedirectToAdminLogin(pathname: string, hasUser: boolean): boolean`, `src/middleware.ts`, Supabase clients, `src/types/database.ts`, font & theme tokens di `src/app/layout.tsx` dan `src/app/globals.css`**

Ikuti token warna dan 4 Google Fonts (`Instrument_Serif`, `Plus_Jakarta_Sans`, `Caveat`, `JetBrains_Mono`) dari `docs/DESIGN.md` dan tipe tabel dari `docs/DATABASE.md`.

- [ ] **Step 5: Verifikasi test lulus dan build typecheck bersih**

Run: `npx vitest run tests/middleware.test.ts && npx tsc --noEmit`  
Expected: PASS (3 tests) dan 0 TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "chore: scaffold Next.js app, Warm Editorial theme tokens, and Supabase clients"
```

---

### Task 2: Security Utilities (Profanity Filter, OP Token, Rate Limit, Turnstile & Zod Schemas)

**Files:**
- Create: `src/lib/validations/schemas.ts`
- Create: `src/lib/security/profanity.ts`
- Create: `src/lib/security/op-token.ts`
- Create: `src/lib/security/turnstile.ts`
- Create: `src/lib/security/rate-limit.ts`
- Test: `tests/security.test.ts`

**Interfaces:**
- Consumes: `createServiceSupabaseClient` dari Task 1.
- Produces:
  - `createConfessSchema`, `createReplySchema`, `studentSchema`, `albumSchema`, `siteSettingsSchema` di `src/lib/validations/schemas.ts`
  - `containsProfanity(text: string): boolean` di `src/lib/security/profanity.ts`
  - `generateOpToken(): { rawToken: string; tokenHash: string }` dan `verifyOpToken(rawToken: string, storedHash: string): boolean` di `src/lib/security/op-token.ts`
  - `verifyTurnstileToken(token: string, remoteIp?: string): Promise<boolean>` di `src/lib/security/turnstile.ts`
  - `checkAndRecordRateLimit(ip: string, action: 'confess' | 'reply', cooldownSeconds: number): Promise<{ allowed: boolean; retryAfter: number }>` di `src/lib/security/rate-limit.ts`

- [ ] **Step 1: Tulis failing test di `tests/security.test.ts` (mencakup Review Focus #2)**

```ts
import { describe, it, expect } from 'vitest';
import { containsProfanity } from '@/lib/security/profanity';
import { generateOpToken, verifyOpToken } from '@/lib/security/op-token';
import { createConfessSchema } from '@/lib/validations/schemas';

describe('security utilities', () => {
  it('catches profanity with mixed case and punctuation bypasses', () => {
    expect(containsProfanity('Dasar a.n.j.i.n.g lo')).toBe(true);
    expect(containsProfanity('K0NT0L banget')).toBe(true);
    expect(containsProfanity('Semangat ujiannya teman-teman!')).toBe(false);
  });

  it('verifies generated OP token with constant-time comparison', () => {
    process.env.OP_TOKEN_SALT = 'test-salt';
    const { rawToken, tokenHash } = generateOpToken();
    expect(verifyOpToken(rawToken, tokenHash)).toBe(true);
    expect(verifyOpToken('wrong-token', tokenHash)).toBe(false);
  });

  it('enforces confess character bounds (to_name <= 50, message 3..400)', () => {
    const valid = createConfessSchema.safeParse({
      to_name: 'Semua',
      message: 'Halo teman-teman!',
      burn_duration: '6h',
      turnstile_token: 'tok',
    });
    expect(valid.success).toBe(true);

    const tooLong = createConfessSchema.safeParse({
      to_name: 'A',
      message: 'x'.repeat(401),
      burn_duration: 'none',
      turnstile_token: 'tok',
    });
    expect(tooLong.success).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/security.test.ts`  
Expected: FAIL karena modul security & schema belum dibuat.

- [ ] **Step 3: Implementasikan seluruh file di `src/lib/validations/schemas.ts` dan `src/lib/security/*`**

Normalisasi teks pada `containsProfanity` harus membersihkan tanda baca pemisah huruf, mengganti leetspeak umum (`0->o`, `1->i`, `3->e`, `4->a`, `5->s`), dan mencocokkan batas kata agar tidak *false positive* pada kata normal. `verifyOpToken` wajib memakai `crypto.timingSafeEqual`.

- [ ] **Step 4: Jalankan test untuk verifikasi lulus**

Run: `npx vitest run tests/security.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations src/lib/security tests/security.test.ts
git commit -m "feat: add validation schemas, profanity filter, OP token hashing, and rate limiter"
```

---

### Task 3: Public Confess & Reply API Route Handlers

**Files:**
- Create: `src/app/api/confess/route.ts`
- Create: `src/app/api/confess/[id]/replies/route.ts`
- Test: `tests/api-confess.test.ts`

**Interfaces:**
- Consumes: `createServiceSupabaseClient` (Task 1), seluruh helper security & Zod schemas (Task 2).
- Produces:
  - `GET /api/confess` (query params: `q`, `filter=all|burn|popular`)
  - `POST /api/confess` → `{ id, op_token, expires_at }` (`201`)
  - `POST /api/confess/[id]/replies` → `{ id, confess_id, message, is_op, created_at }` (`201`)

- [ ] **Step 1: Tulis failing test di `tests/api-confess.test.ts` (mencakup Review Focus #1 & #3)**

```ts
import { describe, it, expect } from 'vitest';
import { computeExpiresAt, isConfessExpired } from '@/lib/security/burn-logic';

describe('burn confess timing rules', () => {
  it('computes null for none, +6h for 6h, +24h for 24h', () => {
    const base = new Date('2026-11-27T00:00:00.000Z');
    expect(computeExpiresAt('none', base)).toBeNull();
    expect(computeExpiresAt('6h', base)?.toISOString()).toBe('2026-11-27T06:00:00.000Z');
    expect(computeExpiresAt('24h', base)?.toISOString()).toBe('2026-11-28T00:00:00.000Z');
  });

  it('marks confess expired when expires_at <= now (410 Gone guard)', () => {
    const now = new Date('2026-11-27T06:00:01.000Z');
    expect(isConfessExpired('2026-11-27T06:00:00.000Z', now)).toBe(true);
    expect(isConfessExpired('2026-11-27T06:05:00.000Z', now)).toBe(false);
    expect(isConfessExpired(null, now)).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/api-confess.test.ts`  
Expected: FAIL karena `burn-logic` belum dibuat.

- [ ] **Step 3: Implementasikan `src/lib/security/burn-logic.ts`, `src/app/api/confess/route.ts`, dan `src/app/api/confess/[id]/replies/route.ts`**

Pastikan urutan pemeriksaan sesuai `docs/ARCHITECTURE.md` bagian 3: cek `site_settings.is_confess_open` (`403`), verifikasi Turnstile (`400`), cek rate limit (`429`), cek profanity (`400`), dan pada reply cek `isConfessExpired` (`410`). Pastikan `GET /api/confess` membaca dari view `public_confesses` sehingga `op_token_hash` tidak pernah bocor.

- [ ] **Step 4: Jalankan test untuk verifikasi lulus**

Run: `npx vitest run tests/api-confess.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/security/burn-logic.ts src/app/api/confess tests/api-confess.test.ts
git commit -m "feat: implement public confess and reply API routes with Turnstile and Burn guard"
```

---

### Task 4: Public Layout, Beranda (`/`) & Profil Siswa (`/siswa`)

**Files:**
- Create: `src/components/layout/PublicNavbar.tsx`, `src/components/layout/PublicFooter.tsx`, `src/app/(public)/layout.tsx`
- Create: `src/components/home/HeroSection.tsx`, `src/components/home/ClassInfoStrip.tsx`, `src/app/(public)/page.tsx`
- Create: `src/components/students/StudentCard.tsx`, `src/components/students/StudentDetailModal.tsx`, `src/components/students/StudentGrid.tsx`, `src/app/(public)/siswa/page.tsx`
- Test: `tests/students.test.tsx`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `SiteSettings`, `Student`, `Album` (Task 1).
- Produces: Halaman `/` dan `/siswa` siap tampil dengan gaya *Warm Editorial Scrapbook*.

- [ ] **Step 1: Tulis failing test di `tests/students.test.tsx` (mencakup Review Focus #4)**

```tsx
import { describe, it, expect } from 'vitest';
import { resolveStudentPhotos, filterStudents } from '@/components/students/student-helpers';

describe('student display helpers', () => {
  it('falls back to formal photo when candid_photo_url is missing', () => {
    const photos = resolveStudentPhotos('/formal.webp', null);
    expect(photos.formal).toBe('/formal.webp');
    expect(photos.candid).toBe('/formal.webp');
    expect(photos.hasDistinctCandid).toBe(false);
  });

  it('filters students by full_name or nickname case-insensitively', () => {
    const list = [
      { id: '1', absent_number: 1, full_name: 'Alifka Areiga', nickname: 'Alips' },
      { id: '2', absent_number: 2, full_name: 'Nony Zeina', nickname: 'Nony' },
    ] as any;
    expect(filterStudents(list, 'alips')).toHaveLength(1);
    expect(filterStudents(list, 'zeina')).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/students.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `student-helpers.ts`, layout publik, Beranda (`/`), dan Profil Siswa (`/siswa`)**

Terapkan paper grain overlay di `(public)/layout.tsx`, efek hover/tap formal-ke-aib dengan rotasi polaroid tipis (`±1deg`) dan quote berfont `Caveat` di `StudentCard.tsx`, serta modal detail dengan switch foto formal/aib di `StudentDetailModal.tsx`.

- [ ] **Step 4: Jalankan test dan verifikasi TypeScript**

Run: `npx vitest run tests/students.test.tsx && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/\(public\) src/components/layout src/components/home src/components/students tests/students.test.tsx
git commit -m "feat: build Warm Editorial Scrapbook home page and interactive student profiles"
```

---

### Task 5: Galeri & Album (`/galeri` & `/galeri/[slug]`) + Lightbox

**Files:**
- Create: `src/components/gallery/AlbumCard.tsx`, `src/components/gallery/GalleryFilter.tsx`, `src/components/gallery/MasonryGrid.tsx`, `src/components/gallery/LightboxModal.tsx`
- Create: `src/app/(public)/galeri/page.tsx`, `src/app/(public)/galeri/[slug]/page.tsx`
- Test: `tests/gallery.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `Album`, `Photo` (Task 1).
- Produces: Halaman `/galeri` (filter kategori `resmi`, `acara`, `random`, `aib`) dan `/galeri/[slug]` (masonry + aksen *washi tape* khusus `aib` + Lightbox download).

- [ ] **Step 1: Tulis failing test di `tests/gallery.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { getNextLightboxIndex, shouldShowWashiTape } from '@/components/gallery/gallery-helpers';

describe('gallery helpers', () => {
  it('wraps lightbox index smoothly at boundaries', () => {
    expect(getNextLightboxIndex(0, -1, 5)).toBe(4);
    expect(getNextLightboxIndex(4, 1, 5)).toBe(0);
  });

  it('enables washi tape accent exclusively for aib category', () => {
    expect(shouldShowWashiTape('aib')).toBe(true);
    expect(shouldShowWashiTape('resmi')).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/gallery.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `gallery-helpers.ts`, komponen galeri, dan halaman `/galeri` & `/galeri/[slug]`**

Cover album memakai efek tumpukan polaroid 3 lapis; Lightbox mendukung navigasi keyboard (`ArrowLeft`, `ArrowRight`, `Escape`) serta tombol unduh langsung.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/gallery.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/gallery src/app/\(public\)/galeri tests/gallery.test.ts
git commit -m "feat: add categorized gallery albums, washi-tape aib styling, and lightbox viewer"
```

---

### Task 6: Confess Wall UI, Burn Countdown, Reply Thread & 3-Template Download Card

**Files:**
- Create: `src/components/confess/BurnCountdown.tsx`, `src/components/confess/ConfessCard.tsx`, `src/components/confess/CreateConfessModal.tsx`, `src/components/confess/ReplySection.tsx`
- Create: `src/components/confess/templates/EditorialCardTemplate.tsx`, `src/components/confess/templates/ReceiptCardTemplate.tsx`, `src/components/confess/templates/LetterCardTemplate.tsx`
- Create: `src/components/confess/DownloadCardModal.tsx`, `src/lib/export/download-card.ts`
- Create: `src/app/(public)/confess/page.tsx`, `src/app/(public)/confess/[id]/page.tsx`
- Test: `tests/download-card.test.ts`

**Interfaces:**
- Consumes: API `/api/confess` & `/api/confess/[id]/replies` (Task 3).
- Produces: UI lengkap Confess Wall, manajemen `localStorage` (`clever_op_tokens`), dan exporter PNG 3 template (9:16 & 1:1).

- [ ] **Step 1: Tulis failing test di `tests/download-card.test.ts` (mencakup Review Focus #5)**

```ts
import { describe, it, expect } from 'vitest';
import { toggleSelectedReply, getAdaptiveQuoteSize } from '@/lib/export/card-helpers';

describe('download card selection & typography helpers', () => {
  it('caps selected replies at maximum 3 items', () => {
    let selected: string[] = [];
    selected = toggleSelectedReply(selected, 'r1');
    selected = toggleSelectedReply(selected, 'r2');
    selected = toggleSelectedReply(selected, 'r3');
    selected = toggleSelectedReply(selected, 'r4'); // harus diabaikan
    expect(selected).toEqual(['r1', 'r2', 'r3']);
    selected = toggleSelectedReply(selected, 'r2'); // deselect tetap jalan
    expect(selected).toEqual(['r1', 'r3']);
  });

  it('scales down font size for long messages on 1:1 ratio', () => {
    expect(getAdaptiveQuoteSize(50, '1:1')).toBe('lg');
    expect(getAdaptiveQuoteSize(360, '1:1')).toBe('sm');
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/download-card.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `card-helpers.ts`, `download-card.ts`, ketiga template kartu, `DownloadCardModal.tsx`, dan halaman `/confess` & `/confess/[id]`**

Pastikan:
- Saat `BurnCountdown` menyentuh `00:00:00`, status kartu berubah menjadi kedaluwarsa dan tombol Reply & Download dinonaktifkan.
- `DownloadCardModal` menampilkan preview live 3 template (`Editorial`, `Struk Belanja` dengan barcode SVG, `Kertas Surat` dengan selotip), switcher `9:16` / `1:1`, checklist maksimal 3 balasan, dan stempel merah `[SAVED BEFORE BURNED • HH:MM]` otomatis untuk pesan *Burn*.
- `download-card.ts` menunggu `document.fonts.ready` dan melakukan 1x warm-up call `toPng` sebelum unduh final.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/download-card.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/confess src/lib/export src/app/\(public\)/confess tests/download-card.test.ts
git commit -m "feat: add Confess Wall UI, Burn countdown, OP replies, and 3-template PNG exporter"
```

---

### Task 7: Client-Side WebP Compression & Dashboard Admin (`/admin`)

**Files:**
- Create: `src/lib/media/compress.ts`, `src/lib/media/storage.ts`
- Create: `src/actions/auth.ts`, `src/actions/students.ts`, `src/actions/albums.ts`, `src/actions/confess-admin.ts`, `src/actions/settings.ts`
- Create: `src/components/layout/AdminSidebar.tsx`
- Create: `src/app/admin/login/page.tsx`, `src/app/admin/(dashboard)/layout.tsx`, `src/app/admin/(dashboard)/page.tsx`
- Create: `src/app/admin/(dashboard)/siswa/page.tsx`, `src/app/admin/(dashboard)/galeri/page.tsx`, `src/app/admin/(dashboard)/confess/page.tsx`, `src/app/admin/(dashboard)/settings/page.tsx`
- Test: `tests/media-compress.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `createBrowserSupabaseClient` (Task 1), Zod schemas (Task 2).
- Produces: Dashboard multi-admin lengkap dengan CRUD Siswa, CRUD Album + Multi-Upload WebP (concurrency 3 + Retry), Moderasi Confess + Toggle `is_confess_open`, dan Pengaturan Beranda.

- [ ] **Step 1: Tulis failing test di `tests/media-compress.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { validateImageFile, buildStoragePath, slugifyAlbumTitle } from '@/lib/media/media-helpers';

describe('media upload helpers', () => {
  it('accepts jpeg/png/webp under 20MB and rejects unsupported types', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 5_000_000 }).valid).toBe(true);
    expect(validateImageFile({ type: 'application/pdf', size: 100_000 }).valid).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: 25_000_000 }).valid).toBe(false);
  });

  it('generates clean webp storage paths and url-safe album slugs', () => {
    expect(buildStoragePath('albums', 'alb-1', 'photo-1')).toBe('albums/alb-1/photo-1.webp');
    expect(slugifyAlbumTitle('Classmeet & 17 Agustusan 2026!')).toBe('classmeet-17-agustusan-2026');
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/media-compress.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `media-helpers.ts`, `compress.ts`, `storage.ts`, seluruh Server Actions (`src/actions/*`), dan seluruh halaman `/admin`**

Setiap Server Action wajib memverifikasi `supabase.auth.getUser()` sebelum mutasi dan memanggil `revalidatePath` pada halaman publik yang terdampak (`/`, `/siswa`, `/galeri`, `/confess`). Multi-upload di `/admin/galeri` harus menjaga file yang berhasil bila ada file gagal, serta menyediakan tombol *Retry* per file.

- [ ] **Step 4: Verifikasi seluruh unit test & production build**

Run: `npx vitest run && npm run build`  
Expected: Semua test PASS dan `next build` sukses tanpa error.

- [ ] **Step 5: Commit**

```bash
git add src/lib/media src/actions src/components/layout/AdminSidebar.tsx src/app/admin tests/media-compress.test.ts
git commit -m "feat: add multi-admin dashboard with WebP multi-upload, moderation, and settings"
```

---

### Task 8: End-to-End Verification & Production Deploy Checklist

**Files:**
- Verify: Semua rute publik & admin di environment staging/Vercel + Supabase.

- [ ] **Step 1: Jalankan seluruh SQL di `docs/DATABASE.md` pada Supabase SQL Editor dan buat akun admin pertama melalui Supabase Dashboard → Authentication → Add User**
- [ ] **Step 2: Verifikasi RLS & keamanan** — Pastikan request `POST/DELETE` anon ke tabel `students`/`albums`/`confesses` langsung ke REST API Supabase ditolak (`401/403`).
- [ ] **Step 3: Verifikasi media pipeline** — Upload 10 foto ukuran >3 MB lewat `/admin/galeri` dan pastikan objek di bucket `class-media` berformat `.webp` dengan ukuran `< 350 KB`.
- [ ] **Step 4: Verifikasi siklus penuh Confess & Burn** — Kirim confess Burn, balas dari browser yang sama (cek badge **OP**), download ketiga template (9:16 & 1:1) di HP (Chrome Android / Safari iOS), lalu uji toggle `Tutup Confess` dari `/admin/confess`.
- [ ] **Step 5: Deploy ke Vercel** dengan seluruh variabel dari `.env.example` terpasang dan verifikasi Open Graph preview saat link dibagikan ke WA/IG.
