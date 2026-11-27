# CleverZie Digital Yearbook - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun website kelas XII PPLG - RPL 1 (Cleverzie) 100% publik bergaya *Refined Warm Yearbook* (Beranda Stage Split, Profil Siswa formal vs aib, Galeri Balanced Masonry & Lightbox, Confess Wall ramah Wi-Fi sekolah dengan Burn After Reading + lencana OP + 3 template Download Card PNG) beserta Dashboard Multi-Admin berbasis Next.js 15 dan Supabase.

**Architecture:** Aplikasi Next.js 15 App Router (TypeScript + Tailwind CSS v4) terhubung ke Supabase (PostgreSQL, Auth, Storage). Halaman publik membaca lewat Server Components (dengan `op_token_hash` terkunci di level PostgreSQL dan view `public_confesses`), pengiriman confess/reply melewati Route Handlers (`Service Role` + Cloudflare Turnstile Invisible/Managed + Hybrid Rate-Limit cookie/IP + filter kata kasar), dan mutasi Admin melewati Server Actions terautentikasi dengan kompresi WebP client-side berantrean paralel 3 file.

**Tech Stack:** Next.js 15 (`^15.3.0`, App Router, TypeScript), React 19, Tailwind CSS v4, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `@phosphor-icons/react`, `browser-image-compression`, `html-to-image`, `@marsidev/react-turnstile`, `vitest`, `@testing-library/react`, `jsdom`.

**Spec References:** `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`

## Global Constraints

- **Akses Publik Penuh:** Tidak ada gerbang passcode pada `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, `/confess`, dan `/confess/[id]`.
- **Multi-Admin Tanpa Registrasi Publik:** Tidak ada rute `/register`; seluruh Server Action di `src/actions/*` wajib memanggil `requireAdminUser()`.
- **Privasi `op_token_hash`:** `op_token_hash` tidak pernah boleh dipilih atau dikembalikan ke response/props publik; baca daftar confess publik selalu melalui view `public_confesses`.
- **Hybrid Rate-Limit Kelas:** Cooldown personal memakai signed `httpOnly` cookie `cz_cid` (`1` confess / `90s`, `1` reply / `25s`), sedangkan IP publik memakai batas burst (`10` confess / `90s`, `20` reply / `60s`) agar 34 siswa di Wi-Fi sekolah tidak saling memblokir.
- **Next.js 15 Async Contracts:** `cookies()`, `headers()`, `params`, dan `searchParams` wajib di-`await` (`Promise`). `next.config.ts` wajib mengizinkan `*.supabase.co/storage/v1/object/public/class-media/**`.
- **Disiplin Anti-Slop (Hallmark + Design-Taste Floor):**
  - Maksimal 3 keluarga font: `Newsreader` (`--font-serif`), `Plus Jakarta Sans` (`--font-sans`), `JetBrains Mono` (`--font-mono`, khusus angka tabular & struk).
  - Satu warna aksen terkunci `#B83822` (`--color-accent`, kontras `5.42:1` dengan `#FAF7F2`).
  - Satu pustaka ikon: `@phosphor-icons/react` (dilarang `lucide-react` atau emoji sebagai ikon UI).
  - **Nol karakter em-dash (`—`) atau en-dash (`–`)** pada string UI/seed/template, **nol `transition-all`**, **nol `h-screen`** (gunakan `min-h-[100dvh]` / turunannya), **nol *tracked-caps eyebrow***, dan wajib menyediakan fallback `prefers-reduced-motion: reduce`.
- **Media & Export:** Upload foto admin wajib dikompresi ke `.webp` (`maxWidthOrHeight: 1600`, `maxSizeMB: 0.3`). Download Card mendukung `9:16` (`1080x1920`) dan `1:1` (`1080x1080`), 3 template, maks. 3 balasan terpilih, serta `document.fonts.ready` + 1x *warm-up render*.

---

### Task 1: Project Scaffolding, Next.js Config, Design Tokens & Supabase Clients

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `tests/setup.ts`, `.env.example`
- Create: `src/types/database.ts`
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/service.ts`
- Create: `src/lib/security/admin-guard.ts`, `src/middleware.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`
- Test: `tests/middleware.test.ts`

**Interfaces:**
- Consumes: Variabel environment dari `docs/ARCHITECTURE.md` bagian 6.
- Produces:
  - `SiteSettings`, `CommitteeMember`, `Student`, `StudentSocialLinks`, `AlbumCategory`, `Album`, `Photo`, `PublicConfess`, `Reply` di `src/types/database.ts`
  - `createBrowserSupabaseClient()` di `src/lib/supabase/client.ts`
  - `createServerSupabaseClient(): Promise<SupabaseClient>` di `src/lib/supabase/server.ts`
  - `createServiceSupabaseClient()` di `src/lib/supabase/service.ts`
  - `shouldRedirectToAdminLogin(pathname: string, hasUser: boolean): boolean` di `src/lib/security/admin-guard.ts`

- [ ] **Step 1: Inisialisasi proyek Next.js 15 (TypeScript + Tailwind v4) dan pasang dependensi proyek**

Run:
```bash
npx create-next-app@15 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --yes
npm install @supabase/supabase-js @supabase/ssr zod @phosphor-icons/react browser-image-compression html-to-image @marsidev/react-turnstile
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom
```
Expected: Proyek terinisialisasi tanpa error. Pastikan `.gitignore` tetap mengabaikan `.env*.local` dan `*.zip`.

- [ ] **Step 2: Konfigurasi `vitest.config.ts`, `tests/setup.ts`, `next.config.ts`, dan `.env.example`**

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

```ts
// tests/setup.ts
import '@testing-library/jest-dom/vitest';
```

```ts
// next.config.ts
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

- [ ] **Step 3: Tulis failing test untuk guard rute admin di `tests/middleware.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { shouldRedirectToAdminLogin } from '@/lib/security/admin-guard';

describe('shouldRedirectToAdminLogin', () => {
  it('redirects unauthenticated requests targeting protected /admin routes', () => {
    expect(shouldRedirectToAdminLogin('/admin', false)).toBe(true);
    expect(shouldRedirectToAdminLogin('/admin/siswa', false)).toBe(true);
  });

  it('allows unauthenticated access to /admin/login and all public routes', () => {
    expect(shouldRedirectToAdminLogin('/admin/login', false)).toBe(false);
    expect(shouldRedirectToAdminLogin('/', false)).toBe(false);
    expect(shouldRedirectToAdminLogin('/confess', false)).toBe(false);
  });

  it('allows authenticated admin users on /admin routes', () => {
    expect(shouldRedirectToAdminLogin('/admin/galeri', true)).toBe(false);
  });
});
```

- [ ] **Step 4: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/middleware.test.ts`  
Expected: FAIL (`Cannot find module '@/lib/security/admin-guard'`).

- [ ] **Step 5: Implementasikan `src/types/database.ts`, Supabase clients, `admin-guard.ts`, `middleware.ts`, `globals.css`, dan `layout.tsx`**

```ts
// src/lib/security/admin-guard.ts
export function shouldRedirectToAdminLogin(pathname: string, hasUser: boolean): boolean {
  if (!pathname.startsWith('/admin')) return false;
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) return false;
  return !hasUser;
}
```

Pastikan:
- `src/app/layout.tsx` memuat `Newsreader`, `Plus_Jakarta_Sans`, dan `JetBrains_Mono` dari `next/font/google` dengan CSS variables `--font-newsreader`, `--font-plus-jakarta`, `--font-jetbrains-mono`.
- `src/app/globals.css` menetapkan seluruh token `:root` + `@theme inline` dari `docs/DESIGN.md`, `overflow-x: clip`, `:focus-visible` instan `2px solid var(--color-accent)`, serta aturan `@media (prefers-reduced-motion: reduce)`.
- `src/lib/supabase/server.ts` menggunakan `const cookieStore = await cookies()` (async Next.js 15).

- [ ] **Step 6: Verifikasi test lulus dan TypeScript bersih**

Run: `npx vitest run tests/middleware.test.ts && npx tsc --noEmit`  
Expected: PASS (3 tests) dan 0 error TypeScript.

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "chore: scaffold Next.js 15, Refined Warm Yearbook tokens, and Supabase clients"
```

---

### Task 2: Validation Schemas, Profanity Filter, OP Token & Signed Device Cookie

**Files:**
- Create: `src/lib/validations/schemas.ts`
- Create: `src/lib/security/profanity.ts`
- Create: `src/lib/security/op-token.ts`
- Create: `src/lib/security/client-cookie.ts`
- Create: `src/lib/security/burn-logic.ts`
- Test: `tests/security-core.test.ts`

**Interfaces:**
- Consumes: Node `node:crypto` & `zod`.
- Produces:
  - `createConfessSchema`, `createReplySchema`, `studentInputSchema`, `albumInputSchema`, `siteSettingsInputSchema` di `src/lib/validations/schemas.ts`
  - `containsProfanity(text: string): boolean` di `src/lib/security/profanity.ts`
  - `generateOpToken(salt?: string): { rawToken: string; tokenHash: string }` dan `verifyOpToken(rawToken: string, storedHash: string, salt?: string): boolean` di `src/lib/security/op-token.ts`
  - `signDeviceId(deviceId: string, secret: string): string` dan `verifySignedDeviceId(cookieValue: string | undefined, secret: string): string | null` di `src/lib/security/client-cookie.ts`
  - `computeExpiresAt(duration: 'none' | '6h' | '24h', now?: Date): Date | null` dan `isConfessExpired(expiresAt: string | null, now?: Date): boolean` di `src/lib/security/burn-logic.ts`

- [ ] **Step 1: Tulis failing test di `tests/security-core.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { containsProfanity } from '@/lib/security/profanity';
import { generateOpToken, verifyOpToken } from '@/lib/security/op-token';
import { signDeviceId, verifySignedDeviceId } from '@/lib/security/client-cookie';
import { computeExpiresAt, isConfessExpired } from '@/lib/security/burn-logic';
import { createConfessSchema } from '@/lib/validations/schemas';

describe('core security & validation utilities', () => {
  it('blocks profanity with punctuation and leetspeak while allowing clean Indonesian phrases', () => {
    expect(containsProfanity('Dasar a.n.j.i.n.g banget')).toBe(true);
    expect(containsProfanity('K0NT0L parah')).toBe(true);
    expect(containsProfanity('Semangat ujian praktik besok teman-teman!')).toBe(false);
  });

  it('generates and verifies OP token hashes in constant time', () => {
    const { rawToken, tokenHash } = generateOpToken('unit-salt');
    expect(verifyOpToken(rawToken, tokenHash, 'unit-salt')).toBe(true);
    expect(verifyOpToken('tampered-token', tokenHash, 'unit-salt')).toBe(false);
  });

  it('signs and validates cz_cid device cookies and rejects tampered signatures', () => {
    const signed = signDeviceId('dev-123', 'cookie-secret');
    expect(verifySignedDeviceId(signed, 'cookie-secret')).toBe('dev-123');
    expect(verifySignedDeviceId(`${signed}x`, 'cookie-secret')).toBeNull();
    expect(verifySignedDeviceId(undefined, 'cookie-secret')).toBeNull();
  });

  it('computes burn expiry and detects expired timestamps accurately', () => {
    const base = new Date('2026-11-27T00:00:00.000Z');
    expect(computeExpiresAt('none', base)).toBeNull();
    expect(computeExpiresAt('6h', base)?.toISOString()).toBe('2026-11-27T06:00:00.000Z');
    expect(computeExpiresAt('24h', base)?.toISOString()).toBe('2026-11-28T00:00:00.000Z');
    expect(isConfessExpired('2026-11-27T06:00:00.000Z', new Date('2026-11-27T06:00:00.000Z'))).toBe(true);
    expect(isConfessExpired(null, base)).toBe(false);
  });

  it('validates confess bounds (to_name 1..50, message 3..400)', () => {
    expect(
      createConfessSchema.safeParse({
        to_name: 'Semua',
        message: 'Terima kasih tumpangan hotspotnya!',
        burn_duration: '24h',
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(true);
    expect(
      createConfessSchema.safeParse({
        to_name: '',
        message: 'x'.repeat(401),
        burn_duration: 'none',
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/security-core.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `schemas.ts`, `profanity.ts`, `op-token.ts`, `client-cookie.ts`, dan `burn-logic.ts`**

Pastikan:
- `profanity.ts` menormalisasi teks huruf kecil, mengubah angka leetspeak (`0->o`, `1->i`, `3->e`, `4->a`, `5->s`), menghapus pemisah tanda baca di tengah kata, dan memeriksa batas kata agar kata umum bahasa Indonesia tidak terkena *false positive*.
- `op-token.ts` dan `client-cookie.ts` menggunakan `crypto.timingSafeEqual` dengan pengecekan panjang `Buffer` terlebih dahulu agar tidak melempar `RangeError`.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/security-core.test.ts && npx tsc --noEmit`  
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations src/lib/security tests/security-core.test.ts
git commit -m "feat: add Zod schemas, profanity normalizer, OP hashing, and signed device cookies"
```

---

### Task 3: Cloudflare Turnstile Verifier & Classroom-Safe Hybrid Rate Limiter

**Files:**
- Create: `src/lib/security/turnstile.ts`
- Create: `src/lib/security/rate-limit.ts`
- Test: `tests/rate-limit.test.ts`

**Interfaces:**
- Consumes: `createServiceSupabaseClient` (Task 1).
- Produces:
  - `verifyTurnstileToken(token: string, remoteIp?: string): Promise<boolean>` di `src/lib/security/turnstile.ts`
  - `evaluateBucketWindow(existing: { window_start: string; hit_count: number } | null, maxHits: number, windowSeconds: number, now: Date): { allowed: boolean; nextWindowStart: string; nextHitCount: number; retryAfter: number }` di `src/lib/security/rate-limit.ts`
  - `checkHybridRateLimit(params: { deviceId: string; ip: string; action: 'confess' | 'reply' }): Promise<{ allowed: boolean; retryAfter: number }>` di `src/lib/security/rate-limit.ts`

- [ ] **Step 1: Tulis failing test di `tests/rate-limit.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { evaluateBucketWindow, RATE_LIMIT_POLICY } from '@/lib/security/rate-limit';

describe('classroom-safe hybrid rate limiter', () => {
  const now = new Date('2026-11-27T08:00:30.000Z');

  it('blocks a second confess from the same device within 90s cooldown', () => {
    const existingDevice = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 1 };
    const res = evaluateBucketWindow(
      existingDevice,
      RATE_LIMIT_POLICY.confess.deviceMaxHits,
      RATE_LIMIT_POLICY.confess.deviceWindowSeconds,
      now
    );
    expect(res.allowed).toBe(false);
    expect(res.retryAfter).toBe(60);
  });

  it('allows multiple classmates sharing one school Wi-Fi IP up to burst limit (10 per 90s)', () => {
    const sharedIpFiveHits = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 5 };
    const allowedRes = evaluateBucketWindow(
      sharedIpFiveHits,
      RATE_LIMIT_POLICY.confess.ipMaxHits,
      RATE_LIMIT_POLICY.confess.ipWindowSeconds,
      now
    );
    expect(allowedRes.allowed).toBe(true);
    expect(allowedRes.nextHitCount).toBe(6);

    const sharedIpMaxed = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 10 };
    const blockedRes = evaluateBucketWindow(
      sharedIpMaxed,
      RATE_LIMIT_POLICY.confess.ipMaxHits,
      RATE_LIMIT_POLICY.confess.ipWindowSeconds,
      now
    );
    expect(blockedRes.allowed).toBe(false);
  });

  it('resets bucket cleanly once cooldown window has elapsed', () => {
    const expiredWindow = { window_start: '2026-11-27T07:58:00.000Z', hit_count: 1 };
    const res = evaluateBucketWindow(expiredWindow, 1, 90, now);
    expect(res.allowed).toBe(true);
    expect(res.nextHitCount).toBe(1);
    expect(res.nextWindowStart).toBe(now.toISOString());
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/rate-limit.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `src/lib/security/turnstile.ts` dan `src/lib/security/rate-limit.ts`**

Konstanta `RATE_LIMIT_POLICY`:
- `confess`: `{ deviceMaxHits: 1, deviceWindowSeconds: 90, ipMaxHits: 10, ipWindowSeconds: 90 }`
- `reply`: `{ deviceMaxHits: 1, deviceWindowSeconds: 25, ipMaxHits: 20, ipWindowSeconds: 60 }`

Pada `checkHybridRateLimit`, hash `deviceId` menjadi `dev:<sha256>` dan `ip` menjadi `ip:<sha256>`. Evaluasi kedua bucket terlebih dahulu; hanya lakukan `upsert` ke tabel `confess_rate_limits` bila **kedua** bucket mengembalikan `allowed: true`.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/rate-limit.test.ts && npx tsc --noEmit`  
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/security/turnstile.ts src/lib/security/rate-limit.ts tests/rate-limit.test.ts
git commit -m "feat: implement Turnstile verifier and classroom-safe hybrid rate limiter"
```

---

### Task 4: Public Confess & Reply API Route Handlers

**Files:**
- Create: `src/app/api/confess/route.ts`
- Create: `src/app/api/confess/[id]/replies/route.ts`
- Test: `tests/api-confess-routes.test.ts`

**Interfaces:**
- Consumes: `createServiceSupabaseClient` (Task 1), seluruh helper security & Zod schemas (Task 2 & 3).
- Produces:
  - `GET /api/confess` (query params: `q`, `filter=all|burn|popular`) -> membaca dari view `public_confesses`
  - `POST /api/confess` -> `201 { id, op_token, expires_at }` + `Set-Cookie: cz_cid=...`
  - `POST /api/confess/[id]/replies` (`{ params }: { params: Promise<{ id: string }> }`) -> `201 { id, confess_id, message, is_op, created_at }`

- [ ] **Step 1: Tulis failing integration test di `tests/api-confess-routes.test.ts`**

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/security/turnstile', () => ({
  verifyTurnstileToken: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/lib/security/rate-limit', () => ({
  checkHybridRateLimit: vi.fn().mockResolvedValue({ allowed: true, retryAfter: 0 }),
}));

const mockFrom = vi.fn();
vi.mock('@/lib/supabase/service', () => ({
  createServiceSupabaseClient: () => ({ from: mockFrom }),
}));

import { POST as createConfess } from '@/app/api/confess/route';
import { POST as createReply } from '@/app/api/confess/[id]/replies/route';

describe('confess & reply API route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OP_TOKEN_SALT = 'test-op-salt';
    process.env.RATE_LIMIT_SALT = 'test-rl-salt-32-chars-minimum-len';
  });

  it('returns 403 Forbidden when site_settings.is_confess_open is false', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: false }, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        to_name: 'Semua',
        message: 'Halo teman sekelas!',
        burn_duration: 'none',
        turnstile_token: 'tok',
      }),
    });

    const res = await createConfess(req);
    expect(res.status).toBe(403);
  });

  it('returns 410 Gone when replying to an expired burn confess', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'confesses') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: '11111111-1111-4111-8111-111111111111',
                  expires_at: '2020-01-01T00:00:00.000Z',
                  op_token_hash: 'abc',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess/11111111-1111-4111-8111-111111111111/replies', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: 'Telat balas nih',
        turnstile_token: 'tok',
      }),
    });

    const res = await createReply(req, {
      params: Promise.resolve({ id: '11111111-1111-4111-8111-111111111111' }),
    });
    expect(res.status).toBe(410);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/api-confess-routes.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `src/app/api/confess/route.ts` dan `src/app/api/confess/[id]/replies/route.ts`**

Ikuti urutan validasi ketat di `docs/ARCHITECTURE.md` bagian 4.1 & 4.2:
1. Zod parse -> `400`
2. Cek `is_confess_open` -> `403`
3. Cek `verifyTurnstileToken` -> `400`
4. Baca/buat signed cookie `cz_cid`, jalankan `checkHybridRateLimit` -> `429` (sertakan header `Retry-After`)
5. Cek `containsProfanity` -> `400`
6. Pada reply: cek eksistensi confess (`404`) & `isConfessExpired` (`410`), verifikasi `op_token` -> set `is_op`
7. Insert & kembalikan `NextResponse.json(..., { status: 201 })` beserta cookie `cz_cid` bila baru dibuat. Pastikan `op_token_hash` tidak pernah masuk payload response.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/api-confess-routes.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/confess tests/api-confess-routes.test.ts
git commit -m "feat: add public confess and reply API routes with 403/410/429 guards"
```

---

### Task 5: Public Chrome & Beranda Stage Split (`/`)

**Files:**
- Create: `src/components/layout/PaperGrainOverlay.tsx`, `src/components/layout/PublicNavbar.tsx`, `src/components/layout/PublicFooter.tsx`
- Create: `src/app/(public)/layout.tsx`
- Create: `src/components/home/StageSplitHero.tsx`, `src/components/home/ColophonLedger.tsx`, `src/components/home/FeaturedAlbums.tsx`, `src/components/home/ConfessBand.tsx`
- Create: `src/app/(public)/page.tsx`
- Test: `tests/home.test.tsx`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `SiteSettings`, `Album`, `PublicConfess` (Task 1).
- Produces: Layout publik global + Beranda (`/`) sesuai spek *Refined Warm Yearbook* (`docs/DESIGN.md` bagian 3.1 & 3.2).

- [ ] **Step 1: Tulis failing test di `tests/home.test.tsx`**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StageSplitHero } from '@/components/home/StageSplitHero';

describe('StageSplitHero', () => {
  it('renders class name, edition label, primary CTA, and stand-in photo slot when hero_image_url is null', () => {
    render(
      <StageSplitHero
        settings={{
          id: 1,
          class_name: 'XII PPLG - RPL 1',
          edition_label: 'Cleverzie, edisi 2026/2027',
          tagline: 'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
          homeroom_teacher: 'Ibu Siti',
          hero_image_url: null,
          hero_image_path: null,
          instagram_url: null,
          core_committee_json: [],
          is_confess_open: true,
          updated_at: '2026-11-27T00:00:00.000Z',
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'XII PPLG - RPL 1' })).toBeInTheDocument();
    expect(screen.getByText('Cleverzie, edisi 2026/2027')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jelajahi Siswa' })).toHaveAttribute('href', '/siswa');
    expect(screen.getByRole('link', { name: 'Buka Confess' })).toHaveAttribute('href', '/confess');
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/home.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan komponen layout publik dan 4 seksi Beranda (`/`)**

Pastikan:
- `PublicNavbar`: tinggi `h-16`, desktop 1 baris, mobile *bottom tab bar* bersih memakai ikon `@phosphor-icons/react`.
- `StageSplitHero`: `min-h-[calc(100dvh-4rem)]`, grid `lg:grid-cols-12`, kolom teks 1-5 & kolom foto/slot stand-in 6-12, tanpa *tracked-caps eyebrow* dan tanpa karakter em-dash.
- `ColophonLedger`: susunan asimetris wali kelas, daftar pengurus inti, dan angka riil jumlah siswa & album dalam `JetBrains Mono` (`tabular-nums`).

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/home.test.tsx && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout src/components/home src/app/\(public\)/layout.tsx src/app/\(public\)/page.tsx tests/home.test.tsx
git commit -m "feat: build Refined Warm Yearbook public chrome and Stage Split home page"
```

---

### Task 6: Interactive Student Polaroids & Detail Modal (`/siswa`)

**Files:**
- Create: `src/components/students/student-helpers.ts`
- Create: `src/components/students/StudentCard.tsx`, `src/components/students/StudentDetailModal.tsx`, `src/components/students/StudentGrid.tsx`
- Create: `src/app/(public)/siswa/page.tsx`
- Test: `tests/students.test.tsx`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `Student` (Task 1).
- Produces:
  - `resolveStudentPhotos(formalUrl: string | null, candidUrl: string | null): { formal: string | null; candid: string | null; hasDistinctCandid: boolean }`
  - `filterStudents(students: Student[], query: string): Student[]`
  - Halaman `/siswa` lengkap dengan pencarian real-time, kartu polaroid Formal vs Sisi Lain, dan modal detail.

- [ ] **Step 1: Tulis failing test di `tests/students.test.tsx`**

```tsx
import { describe, it, expect } from 'vitest';
import { resolveStudentPhotos, filterStudents } from '@/components/students/student-helpers';
import type { Student } from '@/types/database';

describe('student display & search helpers', () => {
  it('falls back gracefully to formal photo when candid photo is null', () => {
    const res = resolveStudentPhotos('https://example.supabase.co/formal.webp', null);
    expect(res.formal).toBe('https://example.supabase.co/formal.webp');
    expect(res.candid).toBe('https://example.supabase.co/formal.webp');
    expect(res.hasDistinctCandid).toBe(false);
  });

  it('handles completely empty photo slots without broken URLs', () => {
    const res = resolveStudentPhotos(null, null);
    expect(res.formal).toBeNull();
    expect(res.candid).toBeNull();
  });

  it('filters students by full_name or nickname case-insensitively', () => {
    const sample = [
      { id: '1', absent_number: 1, full_name: 'Alifka Areiga', nickname: 'Alips' },
      { id: '2', absent_number: 2, full_name: 'Nony Zeina', nickname: 'Nony' },
    ] as Student[];

    expect(filterStudents(sample, 'alips')).toHaveLength(1);
    expect(filterStudents(sample, 'ZEINA')).toHaveLength(1);
    expect(filterStudents(sample, '   ')).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/students.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `student-helpers.ts`, `StudentCard.tsx`, `StudentDetailModal.tsx`, `StudentGrid.tsx`, dan `src/app/(public)/siswa/page.tsx`**

Pastikan:
- Input pencarian memiliki `<label htmlFor="student-search">` terlihat jelas di atas kolom input (bukan sekadar placeholder).
- `StudentCard` menganimasikan hanya `transform` dan `opacity` (tanpa `transition-all`), menghormati `motion-reduce:transform-none`, menampilkan kutipan `Newsreader Italic` dengan `leading-[1.15] pb-1`, dan memiliki tombol toggle eksplisit untuk pengguna layar sentuh.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/students.test.tsx && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/students src/app/\(public\)/siswa tests/students.test.tsx
git commit -m "feat: add interactive formal-to-candid student polaroids and detail modal"
```

---

### Task 7: Categorized Albums, Balanced Masonry & Lightbox (`/galeri` & `/galeri/[slug]`)

**Files:**
- Create: `src/components/gallery/gallery-helpers.ts`
- Create: `src/components/gallery/GalleryFilter.tsx`, `src/components/gallery/AlbumCard.tsx`, `src/components/gallery/BalancedMasonry.tsx`, `src/components/gallery/LightboxModal.tsx`
- Create: `src/app/(public)/galeri/page.tsx`, `src/app/(public)/galeri/[slug]/page.tsx`
- Test: `tests/gallery.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `Album`, `AlbumCategory`, `Photo` (Task 1).
- Produces:
  - `distributeIntoColumns<T>(items: T[], columnCount: number): Array<Array<{ item: T; originalIndex: number }>>`
  - `getNextLightboxIndex(current: number, delta: 1 | -1, total: number): number`
  - `shouldShowWashiTape(category: AlbumCategory): boolean`
  - Halaman `/galeri` dan `/galeri/[slug]` (`{ params }: { params: Promise<{ slug: string }> }`).

- [ ] **Step 1: Tulis failing test di `tests/gallery.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  distributeIntoColumns,
  getNextLightboxIndex,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';

describe('gallery layout & lightbox helpers', () => {
  it('distributes photos left-to-right across columns while preserving original Lightbox index', () => {
    const cols = distributeIntoColumns(['p0', 'p1', 'p2', 'p3', 'p4'], 3);
    expect(cols).toHaveLength(3);
    expect(cols[0]).toEqual([
      { item: 'p0', originalIndex: 0 },
      { item: 'p3', originalIndex: 3 },
    ]);
    expect(cols[1]).toEqual([
      { item: 'p1', originalIndex: 1 },
      { item: 'p4', originalIndex: 4 },
    ]);
    expect(cols[2]).toEqual([{ item: 'p2', originalIndex: 2 }]);
  });

  it('wraps lightbox navigation smoothly at array boundaries', () => {
    expect(getNextLightboxIndex(0, -1, 5)).toBe(4);
    expect(getNextLightboxIndex(4, 1, 5)).toBe(0);
  });

  it('shows decorative washi tape exclusively on aib albums', () => {
    expect(shouldShowWashiTape('aib')).toBe(true);
    expect(shouldShowWashiTape('resmi')).toBe(false);
    expect(shouldShowWashiTape('acara')).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/gallery.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `gallery-helpers.ts`, komponen galeri, `/galeri`, dan `/galeri/[slug]`**

Pastikan:
- `/galeri/[slug]/page.tsx` memanggil `const { slug } = await params;` dan memanggil `notFound()` bila slug album tidak ditemukan.
- Elemen SVG *washi tape* memiliki `aria-hidden="true"`.
- `LightboxModal` menangani tombol keyboard `ArrowLeft`, `ArrowRight`, dan `Escape` dengan cleanup `removeEventListener` yang rapi di `useEffect`.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/gallery.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/gallery src/app/\(public\)/galeri tests/gallery.test.ts
git commit -m "feat: add categorized gallery albums, balanced masonry grid, and lightbox"
```

---

### Task 8: Confess Wall UI, Live Burn Countdown, Create Modal & OP Reply Thread

**Files:**
- Create: `src/lib/confess/op-storage.ts`
- Create: `src/components/confess/BurnCountdown.tsx`, `src/components/confess/ConfessCard.tsx`, `src/components/confess/CreateConfessModal.tsx`, `src/components/confess/ReplySection.tsx`
- Create: `src/app/(public)/confess/page.tsx`, `src/app/(public)/confess/[id]/page.tsx`
- Test: `tests/confess-ui.test.tsx`

**Interfaces:**
- Consumes: Endpoint `/api/confess` & `/api/confess/[id]/replies` (Task 4), `@marsidev/react-turnstile`.
- Produces:
  - `saveOpToken(confessId: string, rawToken: string): void` dan `getOpToken(confessId: string): string | undefined` di `src/lib/confess/op-storage.ts`
  - `formatRemainingTime(expiresAt: string, nowMs?: number): { expired: boolean; formatted: string; urgent: boolean }` di `BurnCountdown.tsx`
  - Halaman `/confess` dan `/confess/[id]` (`export const dynamic = 'force-dynamic'`).

- [ ] **Step 1: Tulis failing test di `tests/confess-ui.test.tsx`**

```tsx
import { describe, it, expect, beforeEach } from 'vitest';
import { formatRemainingTime } from '@/components/confess/BurnCountdown';
import { saveOpToken, getOpToken } from '@/lib/confess/op-storage';

describe('confess countdown & OP localStorage token helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('formats active HH:MM:SS countdown and flags <60m urgency', () => {
    const now = Date.parse('2026-11-27T10:00:00.000Z');
    const thirtyMin = formatRemainingTime('2026-11-27T10:30:05.000Z', now);
    expect(thirtyMin).toEqual({ expired: false, formatted: '00:30:05', urgent: true });

    const expired = formatRemainingTime('2026-11-27T09:59:59.000Z', now);
    expect(expired).toEqual({ expired: true, formatted: '00:00:00', urgent: false });
  });

  it('stores and retrieves OP tokens keyed by confess ID under clever_op_tokens', () => {
    saveOpToken('conf-1', 'raw-secret-1');
    expect(getOpToken('conf-1')).toBe('raw-secret-1');
    expect(getOpToken('conf-unknown')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/confess-ui.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `op-storage.ts`, komponen Confess Wall, `/confess`, dan `/confess/[id]`**

Pastikan:
- Saat `BurnCountdown` menyentuh `00:00:00`, `ConfessCard` memanggil callback `onExpire()` yang menonaktifkan tombol `Balas` & `Unduh Kartu` dan menampilkan status *"Pesan ini telah hangus"*.
- Widget Turnstile menggunakan opsi tampilan ringkas/otomatis dan memanggil `turnstileRef.current?.reset()` setiap selesai submit agar balasan berikutnya mulus.
- Jika `site_settings.is_confess_open === false`, tampilkan banner ramah dan nonaktifkan tombol buka modal kirim confess.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/confess-ui.test.tsx && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/confess src/components/confess src/app/\(public\)/confess tests/confess-ui.test.tsx
git commit -m "feat: add Confess Wall UI, live Burn countdown, and anonymous OP reply thread"
```

---

### Task 9: 3-Template PNG Download Card Exporter (`9:16` & `1:1`)

**Files:**
- Create: `src/lib/export/card-helpers.ts`, `src/lib/export/download-card.ts`
- Create: `src/components/confess/templates/EditorialCardTemplate.tsx`, `src/components/confess/templates/ReceiptCardTemplate.tsx`, `src/components/confess/templates/LetterCardTemplate.tsx`
- Create: `src/components/confess/DownloadCardModal.tsx`
- Modify: `src/components/confess/ConfessCard.tsx` (hubungkan tombol `Unduh Kartu` ke `DownloadCardModal`)
- Test: `tests/download-card.test.ts`

**Interfaces:**
- Consumes: `PublicConfess`, `Reply` (Task 1), `html-to-image`.
- Produces:
  - `CardRatio = '9:16' | '1:1'`, `CardTemplateId = 'editorial' | 'receipt' | 'letter'`
  - `toggleSelectedReply(current: string[], replyId: string): string[]`
  - `getAdaptiveQuoteSize(charCount: number, ratio: CardRatio, replyCount: number): 'lg' | 'md' | 'sm'`
  - `generateBarcodeBars(seedId: string): number[]`
  - `exportCardToPng(element: HTMLElement, filename: string): Promise<void>`

- [ ] **Step 1: Tulis failing test di `tests/download-card.test.ts`**

```ts
import { describe, it, expect, vi } from 'vitest';
import {
  toggleSelectedReply,
  getAdaptiveQuoteSize,
  generateBarcodeBars,
} from '@/lib/export/card-helpers';

describe('download card helpers', () => {
  it('enforces a strict maximum of 3 selected replies while allowing deselection', () => {
    let ids: string[] = [];
    ids = toggleSelectedReply(ids, 'r1');
    ids = toggleSelectedReply(ids, 'r2');
    ids = toggleSelectedReply(ids, 'r3');
    ids = toggleSelectedReply(ids, 'r4');
    expect(ids).toEqual(['r1', 'r2', 'r3']);
    ids = toggleSelectedReply(ids, 'r2');
    expect(ids).toEqual(['r1', 'r3']);
  });

  it('adapts quote typography size down for long messages or 3 replies on 1:1 canvas', () => {
    expect(getAdaptiveQuoteSize(60, '9:16', 0)).toBe('lg');
    expect(getAdaptiveQuoteSize(220, '9:16', 2)).toBe('md');
    expect(getAdaptiveQuoteSize(350, '1:1', 3)).toBe('sm');
  });

  it('produces deterministic barcode bar widths from confess ID', () => {
    const first = generateBarcodeBars('confess-uuid-123');
    const second = generateBarcodeBars('confess-uuid-123');
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThanOrEqual(24);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/download-card.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `card-helpers.ts`, `download-card.ts`, ketiga template kartu, dan `DownloadCardModal.tsx`**

Pastikan sesuai spek `docs/DESIGN.md` bagian 4:
- Dimensi kanvas ekspor terkunci pada `540x960` (`9:16`) atau `540x540` (`1:1`) dengan opsi `toPng(el, { pixelRatio: 2, cacheBust: true })`.
- `exportCardToPng` menunggu `await document.fonts.ready`, menjalankan 1x pemanggilan pemanasan `await toPng(...)`, lalu pemanggilan kedua untuk mengunduh file `.png`.
- Ketiga template hanya menggunakan 3 font proyek (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`) dan otomatis menyematkan stempel `[ DISIMPAN SEBELUM HANGUS ]` berwarna `#B83822` apabila `confess.is_burn === true`.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/download-card.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/export src/components/confess tests/download-card.test.ts
git commit -m "feat: add 3-template 1080p PNG confess card exporter with Safari font warm-up"
```

---

### Task 10: Admin Auth, Defense-in-Depth Actions & Student/Settings Management

**Files:**
- Create: `src/lib/security/require-admin.ts`
- Create: `src/lib/media/media-helpers.ts`, `src/lib/media/compress.ts`, `src/lib/media/storage.ts`
- Create: `src/actions/auth.ts`, `src/actions/students.ts`, `src/actions/settings.ts`
- Create: `src/components/layout/AdminSidebar.tsx`, `src/components/admin/StudentFormModal.tsx`
- Create: `src/app/admin/login/page.tsx`, `src/app/admin/(dashboard)/layout.tsx`, `src/app/admin/(dashboard)/page.tsx`
- Create: `src/app/admin/(dashboard)/siswa/page.tsx`, `src/app/admin/(dashboard)/settings/page.tsx`
- Test: `tests/admin-auth-media.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `createBrowserSupabaseClient` (Task 1), `studentInputSchema`, `siteSettingsInputSchema` (Task 2).
- Produces:
  - `requireAdminUser(): Promise<{ id: string; email?: string }>` di `src/lib/security/require-admin.ts`
  - `validateImageFile(file: { type: string; size: number }): { valid: boolean; error?: string }`, `buildStoragePath(scope: 'site' | 'students' | 'albums', ownerId: string, slot: string): string`, `slugifyAlbumTitle(title: string): string` di `src/lib/media/media-helpers.ts`
  - `compressImageToWebP(file: File): Promise<{ blob: Blob; width: number; height: number }>` di `src/lib/media/compress.ts`
  - Server Actions `signInAdmin`, `signOutAdmin`, `createStudent`, `updateStudent`, `deleteStudent`, `updateSiteSettings`.

- [ ] **Step 1: Tulis failing test di `tests/admin-auth-media.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { validateImageFile, buildStoragePath, slugifyAlbumTitle } from '@/lib/media/media-helpers';
import { assertAuthenticatedUser } from '@/lib/security/require-admin';

describe('admin guard & media path helpers', () => {
  it('throws Unauthorized when user object is null', () => {
    expect(() => assertAuthenticatedUser(null)).toThrow('Unauthorized');
    expect(assertAuthenticatedUser({ id: 'adm-1', email: 'admin@cleverzie.id' }).id).toBe('adm-1');
  });

  it('validates allowed image MIME types under 20MB', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 4_000_000 }).valid).toBe(true);
    expect(validateImageFile({ type: 'image/webp', size: 250_000 }).valid).toBe(true);
    expect(validateImageFile({ type: 'application/pdf', size: 100_000 }).valid).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: 21_000_000 }).valid).toBe(false);
  });

  it('builds deterministic .webp storage paths and clean URL slugs', () => {
    expect(buildStoragePath('students', 'stu-1', 'formal-1700')).toBe('students/stu-1/formal-1700.webp');
    expect(slugifyAlbumTitle('Classmeet & 17 Agustusan 2026!')).toBe('classmeet-17-agustusan-2026');
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/admin-auth-media.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `require-admin.ts`, helper media & kompresi WebP, Server Actions (`auth`, `students`, `settings`), serta halaman `/admin/login`, `/admin/siswa`, dan `/admin/settings`**

Pastikan:
- Saat `updateStudent` atau `deleteStudent` mengganti/menghapus foto yang memiliki `formal_photo_path` / `candid_photo_path` lama, hapus file lama dari bucket `class-media` terlebih dahulu lalu panggil `revalidatePath('/')` dan `revalidatePath('/siswa')`.
- Tampilan `/admin` memakai latar bersih `#F8F7F5` tanpa paper grain atau rotasi elemen.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/admin-auth-media.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/security/require-admin.ts src/lib/media src/actions/auth.ts src/actions/students.ts src/actions/settings.ts src/components/layout/AdminSidebar.tsx src/components/admin/StudentFormModal.tsx src/app/admin tests/admin-auth-media.test.ts
git commit -m "feat: add admin auth, WebP compression helpers, and student/settings management"
```

---

### Task 11: Concurrency-3 Multi-Upload Queue, Album Admin & Confess Moderation

**Files:**
- Create: `src/lib/media/upload-queue.ts`
- Create: `src/actions/albums.ts`, `src/actions/confess-admin.ts`
- Create: `src/components/admin/MultiUploadQueue.tsx`, `src/components/admin/AlbumManager.tsx`, `src/components/admin/ConfessModerator.tsx`
- Create: `src/app/admin/(dashboard)/galeri/page.tsx`, `src/app/admin/(dashboard)/confess/page.tsx`
- Test: `tests/upload-queue.test.ts`

**Interfaces:**
- Consumes: `requireAdminUser`, `compressImageToWebP`, `storage.ts` (Task 10).
- Produces:
  - `runConcurrentQueue<T, R>(items: T[], concurrency: number, worker: (item: T, index: number) => Promise<R>): Promise<Array<{ status: 'fulfilled'; value: R } | { status: 'rejected'; reason: unknown }>>` di `src/lib/media/upload-queue.ts`
  - Server Actions `createAlbum`, `updateAlbum`, `deleteAlbum`, `addPhotoRecord`, `deletePhotoRecord`, `deleteConfess`, `deleteReply`, `toggleConfessOpen`.

- [ ] **Step 1: Tulis failing test di `tests/upload-queue.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { runConcurrentQueue } from '@/lib/media/upload-queue';

describe('concurrency-limited multi-upload queue', () => {
  it('never exceeds concurrency limit of 3 and preserves successful items on partial failure', async () => {
    let active = 0;
    let peakActive = 0;
    const files = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'];

    const results = await runConcurrentQueue(files, 3, async (file) => {
      active += 1;
      peakActive = Math.max(peakActive, active);
      await new Promise((r) => setTimeout(r, 15));
      active -= 1;
      if (file === 'f4') throw new Error('Network timeout');
      return `${file}.webp`;
    });

    expect(peakActive).toBeLessThanOrEqual(3);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5);
    expect(results[3].status).toBe('rejected');
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run tests/upload-queue.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implementasikan `upload-queue.ts`, `albums.ts`, `confess-admin.ts`, komponen multi-upload + moderasi, serta `/admin/galeri` dan `/admin/confess`**

Pastikan:
- `MultiUploadQueue` menyimpan state per file (`queued | compressing | uploading | done | error`), sehingga tombol `Coba Lagi` hanya memproses ulang item berstatus `error` tanpa mengunggah ulang foto yang sudah `done`.
- `deletePhotoRecord` dan `deleteAlbum` membersihkan objek `.webp` terkait dari bucket `class-media` serta memanggil `revalidatePath('/galeri')` dan `revalidatePath('/')`.
- `toggleConfessOpen`, `deleteConfess`, dan `deleteReply` memanggil `revalidatePath('/confess')` dan `revalidatePath('/')`.

- [ ] **Step 4: Verifikasi test lulus**

Run: `npx vitest run tests/upload-queue.test.ts && npx tsc --noEmit`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/media/upload-queue.ts src/actions/albums.ts src/actions/confess-admin.ts src/components/admin src/app/admin/\(dashboard\)/galeri src/app/admin/\(dashboard\)/confess tests/upload-queue.test.ts
git commit -m "feat: add concurrency-3 WebP multi-upload queue and admin album/confess moderation"
```

---

### Task 12: Automated Anti-Slop Floor Sweep, Production Build & Deployment Verification

**Files:**
- Create: `tests/anti-slop-sweep.test.ts`
- Verify: Seluruh test suite, `next build`, dan checklist produksi Supabase + Vercel.

**Interfaces:**
- Consumes: Seluruh kode sumber di `src/`.
- Produces: Jaminan mekanis bahwa aturan lantai **Hallmark** & **Design-Taste** tetap terjaga di setiap commit masa depan.

- [ ] **Step 1: Tulis test penjaga disiplin desain & kode di `tests/anti-slop-sweep.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(full);
    if (/\.(ts|tsx|css)$/.test(entry.name)) return [full];
    return [];
  });
}

describe('Anti-Slop Floor Rules (Hallmark + Design-Taste)', () => {
  const srcFiles = collectSourceFiles(path.resolve(__dirname, '../src'));

  it('contains zero banned lucide-react imports, transition-all utilities, or h-screen classes', () => {
    const violations: string[] = [];
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('lucide-react')) violations.push(`${file}: banned lucide-react import`);
      if (/\btransition-all\b/.test(content)) violations.push(`${file}: banned transition-all`);
      if (/\bh-screen\b/.test(content)) violations.push(`${file}: banned h-screen (use 100dvh)`);
    }
    expect(violations).toEqual([]);
  });

  it('contains zero em-dashes or en-dashes in public UI components and pages', () => {
    const publicDirs = [
      path.resolve(__dirname, '../src/app/(public)'),
      path.resolve(__dirname, '../src/components'),
    ];
    const violations: string[] = [];
    for (const dir of publicDirs) {
      for (const file of collectSourceFiles(dir)) {
        const content = fs.readFileSync(file, 'utf8');
        if (/[—–]/.test(content)) violations.push(`${file}: contains banned em/en-dash character`);
      }
    }
    expect(violations).toEqual([]);
  });
});
```

- [ ] **Step 2: Jalankan seluruh test suite & production build**

Run: `npx vitest run && npm run build`  
Expected: Seluruh file test PASS (0 failure) dan `next build` selesai bersih.

- [ ] **Step 3: Verifikasi Backend Supabase & Produksi Vercel**
  1. Eksekusi seluruh SQL di `docs/DATABASE.md` pada Supabase SQL Editor (atau via Supabase MCP) dan buat akun admin pertama di **Authentication -> Users -> Add User**.
  2. Uji keamanan PostgREST: pastikan request `GET /rest/v1/confesses?select=op_token_hash` dengan `anon` key ditolak (`401/403 permission denied`).
  3. Uji multi-upload 10 foto > 3 MB lewat `/admin/galeri` dan pastikan ukuran objek `.webp` di bucket `class-media` berada di bawah `350 KB`.
  4. Uji kirim confess Burn + balasan OP + unduh ketiga template (`9:16` & `1:1`) dari browser HP, lalu deploy ke Vercel.

- [ ] **Step 4: Commit final**

```bash
git add tests/anti-slop-sweep.test.ts
git commit -m "test: add automated Hallmark and Design-Taste anti-slop floor sweep"
```
