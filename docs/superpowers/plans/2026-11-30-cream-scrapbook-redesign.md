# Cream Torn-Paper Spiral Scrapbook Redesign — Implementation Plan

> **For agentic workers:** Follow the approved spec in `docs/superpowers/specs/2026-11-30-cream-scrapbook-redesign-design.md` step by step.

**Goal:** Transform Cleverzie '27 into a warm cream, cobalt-ink, pastel stationery, torn-paper, spiral-bound scrapbook across `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, and `/confess` without changing Supabase, `/api/confess*`, `templates/*`, or `/admin/*`.

**Architecture:** Declare all warm-cream/kraft/cobalt/pastel OKLCH tokens and repeating SVG torn-edge masks inside `src/app/globals.css`, implement 4 modular primitives (`TornPaperEdge`, `SpiralSpine`, `ClassQuoteNote`, `ScrapbookPageHeader`) via TDD, wire the 5-sheet Homepage composition, align inner pages and Vermilion Burn 24h semantics, then verify with Hallmark `sloplint.mjs`, Vitest, `next build`, and live Vercel observability.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind CSS v4 (`@theme inline`), `@phosphor-icons/react`, Vitest + Testing Library.

## Tasks
- [ ] **Step 1:** Update `src/app/globals.css` with Hallmark stamp, `:root` OKLCH cream/kraft/cobalt/pastel/desk/spiral tokens, `.washi-tape-mint`, `.sticky-sky`, `.scrapbook-desk`, `.spiral-rail/.spiral-hole/.spiral-ring`, and `.torn-edge-top/.torn-edge-bottom` CSS masks (no literal colors outside `:root`).
- [ ] **Step 2:** Create `tests/scrapbook-primitives.test.tsx` (failing first), then implement `TornPaperEdge.tsx`, `SpiralSpine.tsx`, `ClassQuoteNote.tsx`, and `ScrapbookPageHeader.tsx` in `src/components/scrapbook/`. Verify tests pass.
- [ ] **Step 3:** Wire `<SpiralSpine>` and 5 torn-paper sheets in `src/app/(public)/page.tsx`, `StudentFilmstrip.tsx`, `FeaturedAlbums.tsx`, `ConfessBand.tsx`, and `ColophonLedger.tsx`.
- [ ] **Step 4:** Upgrade `/siswa`, `/galeri`, `/galeri/[slug]`, and `/confess` headers with `ScrapbookPageHeader`, switch Burn 24h UI to Vermilion (`.burn-ink`/`.burn-border`/`.sticky-burn`), and resolve inner-component `sloplint` items (`BalancedMasonry.tsx`, `ReplySection.tsx`, `DownloadCardModal.tsx` outer chrome, `ConfessCard.tsx`, `BurnCountdown.tsx`, `CreateConfessModal.tsx`).
- [ ] **Step 5:** Run `sloplint.mjs --genre playful` (`0 FAIL, 0 REFLEX`), `npm test`, and `npm run build`.
- [ ] **Step 6:** Commit, push `main`, verify Vercel `READY`, runtime logs clean, and live HTML/CSS responses.
