# Implementation Plan — Cleverzie '27 Scrapbook Paper-Cutouts & Per-Section Imprint Details

**Date:** 2026-12-02  
**Design Spec:** `docs/superpowers/specs/2026-12-02-scrapbook-micro-details-design.md`  
**Goal:** Add richer layered torn paper cutouts (`potongan kertas`) and unique, low-opacity PPLG/RPL + school-nostalgia object imprints (`jiplakan objek`) across all 5 Homepage scrapbook sheets and the 3 main inner-page headers (`/siswa`, `/galeri`, `/confess`) while keeping Hallmark `sloplint.mjs --genre playful` at `0 FAIL, 0 REFLEX`, all Vitest suites passing, and Next.js production build green.

---

## Task 1: Add CSS Tokens, Torn-Scrap Masks, Photo Corners, Ticket Stub & Coffee-Ring Styles
**File:** `src/app/globals.css`
- Add `:root` OKLCH tokens (`--scrap-kraft`, `--scrap-kraft-edge`, `--imprint-ink`, `--imprint-accent`, `--imprint-kraft`, `--imprint-burn`, `--coffee-stain-ring`, `--coffee-stain-wash`, `--photo-corner`).
- Add zero-literal-color CSS classes: `.scrap-kraft`, `.torn-scrap-card`, `.torn-scrap-strip`, `.torn-scrap-corner`, `.ticket-stub-edge`, `.photo-corner-tl/tr/bl/br`, `.coffee-ring-imprint`, `.rubber-stamp-ring`, `.imprint-ink/accent/kraft/burn`, `.viewfinder-tick`.
- **Verify:** `node C:\Users\ASUS\.gemini\config\skills\hallmark\scripts\sloplint.mjs src/app/globals.css --genre playful` exits `0` (`0 FAIL, 0 REFLEX`).

## Task 2: Create Modular Primitives (`TornScrap.tsx`, `PaperImprint.tsx`) & Unit Tests
**Files:**
- `src/components/scrapbook/TornScrap.tsx` (`TornScrap`, `PhotoCorners`)
- `src/components/scrapbook/PaperImprint.tsx` (`PaperImprint` supporting all 8 motif presets: `hero-code-camera`, `students-git-keys`, `gallery-film-floppy`, `confess-post-terminal`, `ledger-coffee-laptop`, `header-siswa`, `header-galeri`, `header-confess`)
- `tests/scrapbook-primitives.test.tsx` (add tests verifying `aria-hidden="true"`, mask/paper variants, `PhotoCorners` diagonal/all modes, and all 8 `PaperImprint` motifs render zero focusable controls)
- **Verify:** `npx vitest run tests/scrapbook-primitives.test.tsx` passes with `0` failures.

## Task 3: Wire Unique Paper Cutouts & Imprints Across All 5 Homepage Sheets
**Files:**
- **Sheet 1:** `src/components/home/StageSplitHero.tsx` & `src/components/home/HeroPolaroidStack.tsx` (`overflow-x-clip`, layered kraft & lined torn scraps behind Polaroid stack, diagonal `PhotoCorners`, sky corner scrap behind count note, `hero-code-camera` imprint).
- **Sheet 2:** `src/components/home/StudentFilmstrip.tsx` & `src/components/scrapbook/ClassQuoteNote.tsx` (`overflow-x-clip`, kraft strip near header, lined torn scrap & `Paperclip` clasp on `ClassQuoteNote`, `students-git-keys` imprint).
- **Sheet 3:** `src/components/home/FeaturedAlbums.tsx` (`overflow-x-clip`, replace plain rectangles behind lead album with torn paper + lined scraps, diagonal `PhotoCorners` on lead Polaroid, `.ticket-stub-edge` perforated ticket styling on *Arsip Aib*, `gallery-film-floppy` imprint).
- **Sheet 4:** `src/components/home/ConfessBand.tsx` (`overflow-x-clip`, kraft card & sky strip torn scraps peeking behind lead sticky note, bottom-right diagonal masking tape corner, `confess-post-terminal` imprint with circular postmark).
- **Sheet 5:** `src/components/home/ColophonLedger.tsx` (`overflow-x-clip`, kraft torn corner & yellow memo tab, `ledger-coffee-laptop` imprint with pure CSS coffee-ring stain, laptop, and `Cleverzie / RPL 1` seal).
- **Verify:** `npx vitest run tests/anti-slop-sweep.test.ts` passes with `0` failures.

## Task 4: Wire Subtle Header Motifs on `/siswa`, `/galeri`, `/confess`
**Files:**
- `src/components/scrapbook/ScrapbookPageHeader.tsx` (optional `motif?: 'siswa' | 'galeri' | 'confess'` prop rendering tucked `<TornScrap variant="strip" />` + `<PaperImprint motif={`header-${motif}`} />`, fully backward-compatible).
- `src/app/(public)/siswa/page.tsx` (`motif="siswa"`)
- `src/app/(public)/galeri/page.tsx` (`motif="galeri"`)
- `src/app/(public)/confess/page.tsx` (`motif="confess"`)
- `tests/scrapbook-primitives.test.tsx` (test `ScrapbookPageHeader` with and without `motif`).
- **Verify:** `npx vitest run tests/scrapbook-primitives.test.tsx` passes with `0` failures.

## Task 5: Full Fresh Verification (`sloplint`, `npm test`, `npm run build`)
- Run Hallmark `sloplint.mjs --genre playful` across all modified & newly created files -> verify **`0 FAIL, 0 REFLEX`**.
- Run full `npm test` -> verify all test files pass.
- Run `npm run build` -> verify `exit 0` and clean route compilation.

## Task 6: Commit, Push, and Verify Live Production on Vercel
- Update spec status to `Implemented` (`docs/superpowers/specs/2026-12-02-scrapbook-micro-details-design.md`).
- Commit cleanly on `main`, push to `origin main`.
- Monitor Vercel deployment via MCP (`list_deployments` / `get_deployment`) until `READY`.
- Verify `get_runtime_logs` has `0` errors and check live HTML/CSS on `https://cleverzie.vercel.app` (`/`, `/siswa`, `/galeri`, `/confess`) returning HTTP `200` with the new scrapbook classes served.
