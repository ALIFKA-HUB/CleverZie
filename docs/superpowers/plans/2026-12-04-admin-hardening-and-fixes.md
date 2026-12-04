# Admin Dashboard Hardening & Bug Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all confirmed `/admin` data-loss, URL-normalization, SSR hydration, modal/portal, upload-queue, and mobile-drawer bugs uncovered during static audit and live browser E2E testing, backed by comprehensive automated unit tests.

**Architecture:** Extract reference-counted, non-throwing Supabase Storage cleanup into `src/lib/media/server-cleanup.ts` and wire all admin server actions (`students`, `albums`, `settings`, `confess-admin`, `auth`) to use PostgreSQL-compatible UUID checks, safe upserts, and complete path revalidation. Add platform-aware social handle normalization in `src/lib/url-safety.ts` shared across admin forms and public renderers, and upgrade admin client components (`ConfessModerator`, `SettingsForm`, `AdminLoginForm`, `StudentFormModal`, `StudentManager`, `AlbumManager`, `MultiUploadQueue`, `AdminSidebar`) with portals, `Escape`/backdrop dismissal, `Asia/Jakarta` formatting, unmount cancellation, and scrollable mobile drawers.

**Tech Stack:** Next.js 15 App Router, React 19 (`createPortal`, `useFormStatus`), TypeScript, Tailwind CSS v4, Supabase JS, Zod v4, Vitest + React Testing Library.

## Global Constraints

- Zero new npm dependencies.
- Zero em-dashes (`—`) or en-dashes (`–`) anywhere inside `src/components/**` or `src/app/(public)/**` (strictly enforced by `tests/anti-slop-sweep.test.ts`).
- Use `@phosphor-icons/react` exclusively for icons (never `lucide-react`).
- Do NOT modify Supabase schema/migrations, `/api/confess*`, `src/lib/security/rate-limit.ts`, or `src/components/confess/templates/*`.
- Never introduce literal hex/rgb colors into public components (`PublicFooter.tsx`, `student-helpers.ts`) or `src/app/globals.css` outside `:root`.
- Existing 93 unit tests across 15 test files must remain green.

---

### Task 1: Reference-Counted Storage Cleanup & Admin Server Action Hardening

**Files:**
- Create: `src/lib/media/server-cleanup.ts`
- Modify: `src/actions/students.ts`
- Modify: `src/actions/albums.ts`
- Modify: `src/actions/settings.ts`
- Modify: `src/actions/confess-admin.ts`
- Modify: `src/actions/auth.ts`
- Test: `tests/admin-server-actions.test.ts`

**Interfaces:**
- Consumes: `removeStorageObjects` from `@/lib/media/storage`, `requireAdminUser` from `@/lib/security/require-admin`, `createServerSupabaseClient` from `@/lib/supabase/server`.
- Produces:
  - `cleanupUnreferencedStoragePaths(supabase: SupabaseClient, candidatePaths: Array<string | null | undefined>): Promise<string[]>` in `src/lib/media/server-cleanup.ts` (returns list of paths actually removed; never throws).

- [ ] **Step 1: Write failing tests in `tests/admin-server-actions.test.ts`**
  - Test `cleanupUnreferencedStoragePaths`:
    1. Preserves `'students/temp-formal.jpg'` when at least 1 row in `students` still references it (`formal_photo_path` or `candid_photo_path`).
    2. Deletes `'students/old-unique.webp'` when 0 rows across `students`, `albums`, `photos`, and `site_settings` reference it.
    3. Swallows errors thrown by `removeStorageObjects` or reference-count queries without throwing (preventing post-commit client rollback).
    4. Rejects traversal/malformed paths (`'../secret'`, `'/abs'`, `''`).
  - Test server action fixes:
    5. `updateStudent` / `deleteStudent` accept seeded non-RFC-9562 PostgreSQL UUIDs like `'00000000-0000-0000-0000-000000000001'`.
    6. `toggleConfessOpen` falls back to `.upsert({ id: 1, is_confess_open })` when `.update()` affects 0 rows.
    7. `signOutAdmin` calls `supabase.auth.signOut()` inside `try/catch` even when `requireAdminUser()` fails on an expired session, before redirecting to `'/admin/login'`.
    8. `createAlbum` retries once with a suffixed slug (`<base>-<short>`) when Postgres returns duplicate slug `23505`.

- [ ] **Step 2: Run `npx vitest run tests/admin-server-actions.test.ts` and confirm RED**

- [ ] **Step 3: Implement `src/lib/media/server-cleanup.ts` and harden all 5 server actions**
  - Create `src/lib/media/server-cleanup.ts`:
    - Filter & deduplicate `candidatePaths` (must be non-empty trimmed string, length <= 500, not starting with `/`, not containing `..`).
    - For each path `p`, run 5 head count queries (`{ count: 'exact', head: true }`):
      - `students` with `.eq('formal_photo_path', p)`
      - `students` with `.eq('candid_photo_path', p)`
      - `albums` with `.eq('cover_photo_path', p)`
      - `photos` with `.eq('storage_path', p)`
      - `site_settings` with `.eq('hero_image_path', p)`
      (Using separate `.eq(...)` queries avoids PostgREST `.or()` comma/paren escaping injection on arbitrary paths!)
    - Only mark `p` safe to delete if all 5 queries return `error === null` and `(count ?? 0) === 0`.
    - Wrap `removeStorageObjects(supabase, deletable)` in `try/catch` so post-commit cleanup never throws.
  - Update `src/actions/students.ts`:
    - Replace `z.string().uuid(...)` on `studentIdSchema` with `z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'ID siswa tidak valid.')`.
    - Replace `removeStorageObjects` in `updateStudent` and `deleteStudent` with `cleanupUnreferencedStoragePaths`.
  - Update `src/actions/albums.ts`:
    - Replace `z.string().uuid(...)` on `albumIdSchema` and `photoIdSchema` with `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`.
    - In `createAlbum`, if `error.code === '23505'`, retry insert once with `${slug}-${Date.now().toString(36).slice(-4)}`.
    - In `deleteAlbum`, check `error` on `photos` SELECT before deleting the album; if `photosError`, return `{ ok: false, error: 'Gagal membaca daftar foto album.' }`.
    - Replace `safeRemoveStorageObjects` in `updateAlbum`, `deleteAlbum`, and `deletePhotoRecord` with `cleanupUnreferencedStoragePaths`.
  - Update `src/actions/settings.ts`:
    - Replace `removeStorageObjects` with `cleanupUnreferencedStoragePaths`.
    - Add `revalidatePath('/', 'layout')` and `revalidatePath('/admin/confess')`.
  - Update `src/actions/confess-admin.ts`:
    - Replace `z.string().uuid(...)` on `uuidSchema` with `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`.
    - In `deleteReply`, check `if (fetchError) return { ok: false, error: 'Gagal memeriksa data balasan.' };` before `!replyRow`.
    - In `toggleConfessOpen`, use `.upsert({ id: 1, is_confess_open: parsed.data, updated_at: new Date().toISOString() }, { onConflict: 'id' })` (or update + fallback upsert if 0 rows returned), and add `revalidatePath('/', 'layout')` + `revalidatePath('/confess/[id]', 'page')`.
  - Update `src/actions/auth.ts`:
    - In `signOutAdmin`, always instantiate `createServerSupabaseClient()` (when `isSupabaseConfigured()`) and call `try { await supabase.auth.signOut(); } catch {}` even if `requireAdminUser()` fails, revalidate `revalidatePath('/admin', 'layout')`, then `redirect('/admin/login')`. Also use `revalidatePath('/admin', 'layout')` in `signInAdmin`.

- [ ] **Step 4: Run `npx vitest run tests/admin-server-actions.test.ts tests/admin-auth-media.test.ts tests/upload-queue.test.ts` and confirm GREEN**

- [ ] **Step 5: Commit Task 1**

---

### Task 2: Social Handle Normalization & Admin Confess / Settings / Login Hardening

**Files:**
- Modify: `src/lib/url-safety.ts`
- Modify: `src/components/students/student-helpers.ts`
- Modify: `src/components/layout/PublicFooter.tsx`
- Modify: `src/app/admin/(dashboard)/settings/page.tsx`
- Modify: `src/components/admin/SettingsForm.tsx`
- Modify: `src/components/admin/ConfessModerator.tsx`
- Modify: `src/components/admin/AdminLoginForm.tsx`
- Test: `tests/admin-social-and-confess.test.tsx`

**Interfaces:**
- Produces in `src/lib/url-safety.ts`:
  - `export type SocialPlatform = 'instagram' | 'tiktok' | 'github' | 'x' | 'website';`
  - `export function normalizeSocialUrl(raw: string | null | undefined, platform: SocialPlatform): string | null;` (keeps existing `getSafeExternalUrl` intact and exported).

- [ ] **Step 1: Write failing tests in `tests/admin-social-and-confess.test.tsx`**
  - Test `normalizeSocialUrl` & `extractSafeSocialLinks`:
    1. Converts `'@alifka.rr'` on `'instagram'` → `'https://instagram.com/alifka.rr'`, `'@alifka'` on `'tiktok'` → `'https://www.tiktok.com/@alifka'`, `'alifka-hub'` on `'github'` → `'https://github.com/alifka-hub'`, `'@alifka'` on `'x'` → `'https://x.com/alifka'`, `'cleverzie.vercel.app'` on `'website'` → `'https://cleverzie.vercel.app/'` (or `'https://cleverzie.vercel.app'`).
    2. Preserves valid `https://...` URLs and rejects `'javascript:alert(1)'`, `'data:text/html,...'`, or spaces/invalid handle chars.
  - Test `ConfessModerator`:
    3. Formats timestamps consistently in `Asia/Jakarta` timezone regardless of host `TZ` and renders Burn expiry status (`Sudah hangus` for past `expires_at`, active countdown/time label for future `expires_at`).
    4. Recovers `toggling` / `busyId` spinner cleanly when a server action throws a network error.
  - Test `SettingsForm`:
    5. Disables submit and shows an error alert when `loadError` prop is passed from `AdminSettingsPage`.
    6. Rejects half-filled committee rows (role without name or name without role) with a validation error instead of silently discarding them.

- [ ] **Step 2: Run `npx vitest run tests/admin-social-and-confess.test.tsx` and confirm RED**

- [ ] **Step 3: Implement social URL normalization, `SettingsForm` safety, `ConfessModerator` WIB/Burn/error fixes, and `AdminLoginForm` `try/catch`**
  - Implement `normalizeSocialUrl` in `src/lib/url-safety.ts` and wire `extractSafeSocialLinks` (`student-helpers.ts`) + `PublicFooter.tsx` (`normalizeSocialUrl(instagramUrl, 'instagram')`).
  - Update `src/app/admin/(dashboard)/settings/page.tsx` to pass `loadError={error ? 'Gagal memuat pengaturan dari database. Muat ulang halaman sebelum menyimpan agar data produksi tidak tertimpa.' : null}` to `SettingsForm`.
  - Update `src/components/admin/SettingsForm.tsx`: accept `loadError?: string | null`, display `role="alert"` banner and disable submit when `Boolean(loadError)`, validate partial committee rows (`role.trim()` XOR `name.trim()`), normalize `instagramUrl` via `normalizeSocialUrl` on submit (showing validation error if non-empty `instagramUrl` returns `null`), and sync state on `initialSettings.updated_at` changes.
  - Update `src/components/admin/ConfessModerator.tsx`: format timestamps with `Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })`, display Burn status from `item.expires_at` (`Sudah hangus` vs `Hangus <WIB time>`), add `break-words` (`whitespace-pre-wrap break-words`) on `to_name` and messages, sync `confessOpen` with `initialConfessOpen`, and wrap `toggleConfessOpen` / `deleteConfess` / `deleteReply` in `try/catch/finally`.
  - Update `src/components/admin/AdminLoginForm.tsx`: wrap `signInAdmin` in `try/catch` so network failures show an Indonesian error message with `role="alert"` and reset `loading` to `false`.

- [ ] **Step 4: Run `npx vitest run tests/admin-social-and-confess.test.tsx tests/students.test.tsx tests/home.test.tsx tests/anti-slop-sweep.test.ts` and confirm GREEN**

- [ ] **Step 5: Commit Task 2**

---

### Task 3: Admin Modals (`createPortal` + `Escape`), `#06` Search, `MultiUploadQueue` Abort Safety, & Mobile `AdminSidebar`

**Files:**
- Modify: `src/components/layout/AdminSidebar.tsx`
- Modify: `src/components/admin/StudentManager.tsx`
- Modify: `src/components/admin/StudentFormModal.tsx`
- Modify: `src/components/admin/AlbumManager.tsx`
- Modify: `src/components/admin/MultiUploadQueue.tsx`
- Test: `tests/admin-ui-modals-sidebar.test.tsx`

**Interfaces:**
- Consumes: `normalizeSocialUrl` from `@/lib/url-safety` (built in Task 2), `formatAbsentNumber` from `@/components/students/student-helpers`.

- [ ] **Step 1: Write failing tests in `tests/admin-ui-modals-sidebar.test.tsx`**
  - Test `StudentManager` & `StudentFormModal`:
    1. Searching `'06'` or `'#06'` matches student with `absent_number: 6` (without matching `#16`/`#26` when `#06` or `06` is typed).
    2. Opening `StudentFormModal` portals `role="dialog"` directly to `document.body` and pressing `Escape` or clicking backdrop closes it cleanly.
  - Test `AlbumManager`:
    3. Opening `Buat Album Baru` portals `role="dialog"` to `document.body` and pressing `Escape` closes it cleanly.
  - Test `AdminSidebar`:
    4. Mobile drawer opens, closes on `Escape`, renders an accessible close button inside the drawer above the backdrop, and has `overflow-y-auto` so `Keluar` remains scrollable on short viewports.
  - Test `MultiUploadQueue`:
    5. File `<input type="file">` is disabled while `running` is true and `"Pilih Banyak Foto"` carries `whitespace-nowrap`.

- [ ] **Step 2: Run `npx vitest run tests/admin-ui-modals-sidebar.test.tsx` and confirm RED**

- [ ] **Step 3: Implement modal portals, `#06` search, upload unmount safety, and scrollable mobile `AdminSidebar`**
  - Update `src/components/layout/AdminSidebar.tsx`:
    - Add `overflow-y-auto` to `navContent` and `<aside>` containers.
    - Fix mobile drawer layering: backdrop `fixed inset-0 z-40` + drawer `<aside role="dialog" aria-modal="true" aria-label="Menu navigasi admin" className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] ... overflow-y-auto">` with an unobstructed close button inside the drawer header, `Escape` key handler, `document.body` scroll lock while `mobileOpen` is true, `useEffect` closing `mobileOpen` on `pathname` change, `onClick={() => setMobileOpen(false)}` on `"Lihat Web Publik"`, and `useFormStatus()` pending state on the `"Keluar"` submit button.
  - Update `src/components/admin/StudentFormModal.tsx`:
    - Portal modal JSX to `document.body` via `createPortal`, lock `document.body.style.overflow = 'hidden'` while `open`, close on `Escape` and backdrop click when `!submitting`, add `disabled={submitting}` to the top-right `X` button, and normalize social fields via `normalizeSocialUrl` before calling `createStudent`/`updateStudent` (reporting a friendly validation error if any non-empty social input fails normalization).
  - Update `src/components/admin/StudentManager.tsx`:
    - Enhance search filter so `formatAbsentNumber(s.absent_number).toLowerCase()` (e.g. `'#06'`) and zero-padded `String(s.absent_number).padStart(2, '0')` (`'06'`) match cleanly alongside name/nickname/role, add `whitespace-nowrap` on `"Ya, Hapus"`, and wrap `deleteStudent` in `try/catch/finally` with an error alert banner on failure.
  - Update `src/components/admin/AlbumManager.tsx`:
    - Portal the Album create/edit modal to `document.body` via `createPortal`, add `Escape` + backdrop close + body scroll lock when `!savingAlbum`, add `disabled={savingAlbum}` on `X` and `Batal`, compute `todayIsoDate()` in `Asia/Jakarta` timezone (`new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())`), add `break-words` on `album.title`, and wrap `deleteAlbum` / `deletePhotoRecord` in `try/catch/finally`.
  - Update `src/components/admin/MultiUploadQueue.tsx`:
    - Add `unmountedRef` (`useEffect` cleanup sets `unmountedRef.current = true`) checked before/after compression, storage upload, `addPhotoRecord`, state updates, and `router.refresh()`.
    - Add `disabled={running}` to `<input ref={fileInputRef} type="file" ... />` and `whitespace-nowrap` to the `"Pilih Banyak Foto"` button.

- [ ] **Step 4: Run full test suite (`npm test`) and confirm 100% GREEN**

- [ ] **Step 5: Commit Task 3**
