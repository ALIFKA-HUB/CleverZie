# Design Specification — Cleverzie '27 Cream Torn-Paper Spiral Scrapbook Redesign

**Date:** 2026-11-30  
**Project:** Cleverzie '27 (`XII PPLG - RPL 1 · Angkatan 2026/2027`)  
**Status:** Draft — Pending User Approval  
**Scope Size:** Project (Global public theme tokens, 3 new modular scrapbook primitives, 5-sheet Homepage redesign, and consistent inner-page scrapbook headers)

---

## 1. Intent & Why

The current public site (`47e60b0`) uses a cool blue-tinted cotton paper (`oklch(97.4% 0.009 248)`) with Cobalt blue accents. While clean and Hallmark-compliant, the cool white-blue canvas feels slightly clinical compared to the warm, nostalgic feeling of a physical Indonesian high school scrapbook.

The goal of this redesign is to transform Cleverzie '27 into an unmistakably **warm, tactile, handmade scrapbook** built around:
- **Warm cream sketchbook paper** as the primary canvas (explicitly requested by the owner),
- **Indonesian school-ink Cobalt Blue** as the single primary action signal, paired with **controlled pastel stationery accents** (washi tape & sticky notes) and semantic **vermilion** strictly for Burn 24-hour alerts,
- **Organic torn-paper seams** separating distinct paper sheets (cream dot-grid, warm kraft, and ruled notebook paper),
- **An open spiral-binder spine** framing the Homepage as a physical notebook on desktop while staying completely uncluttered on mobile, and
- **Lightweight playful interactions** powered by real Supabase class data (flippable hero Polaroid stack, random classmate quote sticky note, and pausable 34-student Polaroid clothesline).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Unmistakably Scrapbook, Never Web App:** Visitors immediately recognize a warm handmade class memory book with torn paper seams, layered Polaroids, masking tape, and notebook pages.
2. **Cohesive Multi-Page Public Identity:** `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, and `/confess` share the exact same warm cream dot-grid canvas, Cobalt ink accent, Polaroid prints, and light torn-memo page headers.
3. **Playful Real-Data Interaction Without Bloat:** Add a `ClassQuoteNote` ("Kutipan Acak Sekelas") interactive sticky note powered by the existing 34-student roster alongside the existing interactive `HeroPolaroidStack` and pausable `StudentFilmstrip`.
4. **Strict Craft & Accessibility:** Pass Hallmark `sloplint.mjs --genre playful` with `0 FAIL, 0 REFLEX`, maintain WCAG AA contrast on all cream/kraft/sticky surfaces, keep `0` horizontal overflow (`320px–1920px`), and preserve `prefers-reduced-motion` support.

### Non-Goals (Explicitly Out of Scope)
- Zero changes to Supabase database schema, RLS policies, Storage buckets/paths, or migrations.
- Zero changes to `/api/confess` or `/api/confess/[id]/replies`, Turnstile verification, rate limiting, or burn expiration logic.
- Zero changes to `DownloadCardModal` PNG export templates (`Editorial`, `Receipt`, `Letter`).
- Zero changes to `/admin/*` UI, layout, or Server Actions (admin remains a clean utilitarian light dashboard).
- No drag-and-drop pointer physics on Polaroids (explicitly ruled out to avoid mobile scroll conflicts) and no new npm dependencies.

### Anti-Goals (Failure Conditions Even If Code Compiles)
- Jagged torn-paper edges applied to photographs or portraits (faces/photos must remain clean Polaroid prints).
- Desktop spiral-binder chrome squeezing content width or causing horizontal scroll on `< 1024px` screens.
- Literal hex/rgb/rgba colors placed outside `:root` in `globals.css` or inline Tailwind arbitrary colors in JSX.
- Section eyebrows above headings, tracked-uppercase micro-labels, middle-dot meta chains (`A · B · C`), em-dashes (`—`), or image zoom-on-hover.
- SSR/CSR hydration mismatch caused by non-deterministic randomness (`Math.random()`) on initial render.

---

## 3. Approaches Considered

### Approach 1 (Selected): Pure CSS Repeating SVG Mask & Modular Scrapbook Primitives
Build torn-paper transitions (`TornPaperEdge`), spiral notebook spine (`SpiralSpine`), and interactive random-quote sticky note (`ClassQuoteNote`) using pure CSS masks/tokens and lightweight semantic React components with zero raster texture images and zero new packages.
- **Why selected:** Crisp at every viewport width (`320px` to `1920px`) with zero stretching, keeps First Load JS around `~120 kB`, allows instant color tuning via `:root` OKLCH tokens, and stays 100% deterministic in tests and Vercel builds.

### Approach 2 (Rejected): Raster Bitmap Texture Assets (`.webp` / `.png`)
Use transparent PNG/WebP cutouts for torn edges, crumpled paper fibers, and metallic spiral rings.
- **Why rejected:** Increases asset payload on every page, distorts or crops awkwardly on extreme viewport aspect ratios, and locks paper colors to static bitmaps rather than CSS tokens.

---

## 4. Visual & Token System (`src/app/globals.css` & `src/app/layout.tsx`)

### Hallmark Stamp & Posture
Line 1 of `src/app/globals.css` declares the owner-requested cream theme explicitly (satisfying Gate 20 & Gate 65 guard):
```css
/* Hallmark · v2.0.0 · genre: playful · redesign: full · theme: cream-scrapbook-cobalt (by request) · posture: restrained · hero: Stage · nav: bookmark-bar · footer: colophon-band · signature: spiral-bound cream scrapbook with torn kraft seams and interactive polaroid stack */
```

### OKLCH Token Palette (All Declared Inside `:root`)
All surfaces use warm cream hues (`~82–90°`), avoiding pure `#fff`/`#000` and zero-chroma grays:

| Role | Token | Value (OKLCH) | Approx Visual | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Main Paper | `--color-paper` | `oklch(96.6% 0.016 86)` | Warm cream sketchbook | Primary dot-grid canvas |
| Polaroid Print | `--color-surface` | `oklch(99.1% 0.006 84)` | Soft ivory photo paper | Polaroid frames, lined sheet, modals |
| Kraft Band | `--color-subtle` | `oklch(91.4% 0.028 78)` | Warm manila/kraft paper | Gallery torn-sheet band & backing mats |
| Primary Ink | `--color-ink` | `oklch(21% 0.026 256)` | Deep fountain-pen navy-charcoal | Headings, body prose, borders |
| Muted Ink | `--color-ink-muted` | `oklch(45% 0.022 72)` | Warm graphite pencil | Secondary captions & descriptions |
| Hairline | `--color-hairline` | `oklch(84.5% 0.024 80)` | Soft kraft rule | Dashed dividers & notebook edges |
| Primary Accent | `--color-accent` | `oklch(47.5% 0.195 262)` | School-ink Cobalt Blue | Single filled CTA, active links, hover highlights |
| Accent Hover | `--color-accent-hover` | `oklch(40.5% 0.195 262)` | Deep Cobalt | Hover fill for primary CTA |
| Accent Ink | `--color-accent-ink` | `oklch(98.5% 0.006 84)` | Warm ivory | Text over Cobalt fill |
| Accent Soft | `--color-accent-soft` | `oklch(94.6% 0.024 258)` | Pale school-ink tint | Subtle Cobalt chips/highlights |
| Burn Signal | `--color-burn` | `oklch(52.5% 0.185 28)` | Vermilion stamp ink | Strictly Mode Hangus 24h alerts |
| Sticky Yellow | `--color-sticky-yellow` | `oklch(95.8% 0.056 98)` | Pastel butter post-it | Quote note, Arsip Aib slip, Confess note |
| Sticky Mint | `--color-sticky-mint` | `oklch(94.6% 0.032 152)` | Pastel sage-mint note | Alternating Confess note |
| Sticky Burn | `--color-sticky-burn` | `oklch(94.6% 0.032 28)` | Soft blush-peach note | Burn 24h Confess note |
| Sticky Sky | `--color-sticky-sky` | `oklch(94.4% 0.028 242)` | Pale sky-blue paper scrap | Secondary scrap/note variation |
| Masking Tape (Cream) | `--tape-tint` | `oklch(91.2% 0.052 90 / 0.82)` | Translucent cream masking tape | Default Polaroid & note tape |
| Masking Tape (Sky) | `--tape-alt` | `oklch(88.8% 0.046 248 / 0.74)` | Translucent pale-blue tape | Secondary alternating tape |
| Masking Tape (Mint) | `--tape-mint` | `oklch(90.5% 0.042 155 / 0.74)` | Translucent mint tape | Third pastel tape variant |
| Highlighter | `--color-highlight` | `oklch(94% 0.092 98)` | Yellow highlighter marker | Active nav swipe & `::selection` |
| Spiral Wire / Hole | `--color-spiral-wire`, `--color-spiral-hole` | `oklch(38% 0.02 255)`, `oklch(82% 0.022 80)` | Dark metal wire & punched recess | Desktop `SpiralSpine` |
| Ultrawide Desk | `--color-desk` | `oklch(93.8% 0.018 82)` | Slightly deeper warm cream desk | Outer gutter behind `1440px` notebook frame on `xl+` (`1440–1920px`) |

### Typography (Unchanged 3-Family Lock)
- **Display (`--font-display`):** `Bricolage Grotesque` (self-hosted local variable `.woff2`) — bold, expressive headings (`font-bold tracking-[-0.03em] leading-[0.98–1.04]`).
- **Body (`--font-body`):** `Plus Jakarta Sans` (`400, 500, 600, 700`) — prose, UI controls, sentence-case untracked metadata, `tabular-nums` on numeric counters.
- **Handwritten Outlier (`--font-outlier`):** `Caveat` (self-hosted local variable `.woff2`) — strictly Polaroid captions, sticky-note greetings/quotes, handwritten margin doodles, and committee names on the lined notebook sheet.
- **No eyebrows, no tracked uppercase labels, no mono-as-costume.**

---

## 5. Component Architecture & Homepage 5-Sheet Narrative

### New Modular Primitives (`src/components/scrapbook/`)

1. **`TornPaperEdge.tsx` (Server Component)**
   - **Props:** `{ position: 'top' | 'bottom'; fillClass: string; className?: string }`
   - **Mechanism:** Full-width `h-[16px] sm:h-[20px]` decorative band (`aria-hidden="true"`) using a CSS repeating seamless SVG data-URI mask (`.torn-edge-top` / `.torn-edge-bottom` declared in `globals.css`, tiled horizontally every `160px` so the organic tear curve never stretches or pixelates at any viewport width from `320px` to `1920px`). Painted with a CSS token background (`bg-subtle`, `bg-paper`, or `bg-surface`) plus a subtle `drop-shadow` token for layered depth.
   - **Gate 47c / 80 safety:** Uses a clean repeating CSS `mask-image` band between paper sheets (not a `clip-path` on a photo and not a drawn SVG illustration).

2. **`SpiralSpine.tsx` (Server Component — Builder/Design Call #1)**
   - **Props:** `{ children: React.ReactNode }`
   - **Mechanism:** Wraps all 5 Homepage sections inside a **bounded, centered open-notebook canvas (`max-w-[1440px] mx-auto`)** resting on a softly deeper warm cream desk backdrop (`bg-[var(--color-desk)]`) at `xl+` (`>= 1280px`).
   - On `xl+`, renders a vertical spiral-binding rail (`w-11 shrink-0`, `aria-hidden="true"`) pinned along the left edge of the `1440px` notebook frame with evenly spaced punched holes, curved metal wire loops, and a soft vertical binding crease; the right side of the `1440px` frame closes cleanly with a crisp hairline page edge (`xl:border-r xl:border-hairline`) and subtle page shadow so Sheet 3's kraft band, `<TornPaperEdge>`, and Sheet 2's `StudentFilmstrip` marquee terminate cleanly inside the bounded notebook page (never floating mid-air on `1920px` monitors and never overlapping marquee edge fades).
   - Below `xl` (`< 1280px`, including mobile `375px` and tablet), the spiral rail and desk wrapper collapse cleanly (`hidden xl:flex` on the spine; full-width `scrapbook-paper` on `< xl`) so 100% of viewport width stays open for photos and prose.

3. **`ClassQuoteNote.tsx` (`'use client'` leaf)**
   - **Props:** `{ students: Array<Pick<HomeStudentPreview, 'id' | 'absent_number' | 'full_name' | 'nickname' | 'quote'>> }`
   - **Behavior:**
     - Filters to students with a non-empty trimmed `quote`. If `0` students have quotes, returns `null`.
     - Initializes `index = 0` deterministically (guarantees identical SSR & initial client HTML — zero hydration mismatch).
     - Renders as a compact tilted pastel sticky note (`.sticky-sky` — giving `--color-sticky-sky` a clear dedicated role distinct from the Hero's `.sticky-yellow` memo scrap — with top `.washi-tape`) showing the quote in curly quotes (`“...”`), student attribution (`Aditya Mahendra` on left, `#01` on right, linking to `/siswa`, zero middle dots), and a tactile button `Acak kutipan` (`ArrowsClockwise` Phosphor icon, `.btn-quiet-zine` compact size) that picks a different index (`next !== current` when `length > 1`).
     - Uses `aria-live="polite"` on the quote container so screen readers announce updates cleanly.

4. **`ScrapbookPageHeader.tsx` (Server Component)**
   - **Props:** `{ title: string; description: string; note?: string; meta?: React.ReactNode; action?: React.ReactNode }`
   - **Mechanism:** Used on `/siswa`, `/galeri`, `/galeri/[slug]`, and `/confess` to unify inner pages with the Homepage scrapbook aesthetic: crisp `Bricolage Grotesque` `<h1>`, concise prose description (`max-w-[60ch]`), optional subtle handwritten margin note (`font-hand`), and a light dashed/torn paper bottom seam separating the header from the page controls. Preserves all existing titles, back links, and counts.

### Homepage 5-Sheet Composition (`src/app/(public)/page.tsx`)

Wrapped inside `<SpiralSpine>` (desktop-only left spiral rail):

1. **Sheet 1 — Scrapbook Cover Collage (`StageSplitHero.tsx` + `HeroPolaroidStack.tsx`):**
   - Cream dot-grid paper canvas, fits above `1280×800` fold.
   - Left (`5fr`): Bold `Bricolage Grotesque` `<h1>` (`XII PPLG - RPL 1`), 1-sentence tagline, warm pastel memo note showing student/album count (`34 siswa dan 4 album kenangan dalam satu buku kelas`), **1 filled primary Cobalt button** (`Jelajahi Siswa` → `/siswa`) + quiet handwritten-styled text link (`Buka Confess` → `/confess`).
   - Right (`7fr`): Interactive `HeroPolaroidStack` (main Polaroid print with dual masking tape + handwritten caption + `Tukar foto (1/3)` button + 2 clickable peeking mini Polaroids from real Supabase albums).
2. **Sheet 2 — Jemuran Polaroid 34 Siswa + Kutipan Acak (`StudentFilmstrip.tsx` + `ClassQuoteNote.tsx`):**
   - Separated from Sheet 1 by subtle whitespace & dashed clothesline string.
   - Header (`34 Wajah, Satu Ruangan`), visible `Jeda / Putar` toggle (`data-loop-toggle`, IntersectionObserver off-screen pause, hover/focus pause), and link `Lihat semua 34 siswa`.
   - Pausable Polaroid clothesline (17 evenly sampled students from `01..34` with alternating cream/sky/mint masking tape, handwritten names, `#absen` number, and hover quote slip).
   - Directly below the clothesline: centered/offset `<ClassQuoteNote students={students} />` sticky note so classmates can cycle quotes from all 34 students without leaving the homepage.
3. **Torn-Paper Transition → Sheet 3 — Album Kenangan di Kertas Kraft (`FeaturedAlbums.tsx`):**
   - Top `<TornPaperEdge position="top" fillClass="bg-subtle" />` tearing from cream into a full-bleed warm kraft paper band (`bg-subtle`), and bottom `<TornPaperEdge position="bottom" fillClass="bg-subtle" />` tearing back out to cream.
   - Left (`7fr`): Stacked Polaroid lead album with layered paper backing sheets & masking tape.
   - Right (`5fr`): 3 tilted mini Polaroid album cards (actual cover photos, category + date below title, no eyebrows).
   - Bottom pinned `.sticky-yellow` slip for **`Arsip Aib`** with `.btn-quiet-zine` link `Buka Arsip Aib` (`/galeri?kategori=aib`).
4. **Sheet 4 — Mading Confess Sticky Notes (`ConfessBand.tsx`):**
   - Cream dot-grid canvas with asymmetric `7fr / 5fr` pinned pastel sticky-note collage (1 wide lead sticky note + 2 stacked side notes in alternating yellow, mint, and blush-burn).
   - Semantic vermilion `role="status"` Burn badge (`2 pesan mau hangus`) + quiet outlined `.btn-quiet-zine` button `Buka Ruang Confess` (`/confess`).
5. **Sheet 5 — Lembar Buku Bergaris Kredit Kelas (`ColophonLedger.tsx`):**
   - Open lined cotton-ivory notebook sheet (`.notebook-lined` with subtle torn top edge via `<TornPaperEdge position="top" fillClass="bg-surface" />`, red vertical margin rule on `lg+`, dual masking tape at corners).
   - Left (`5fr`): `Di Balik Layar`, Wali Kelas (`Bu Ratna Sari Dewi, S.Kom.`), edition note, and hairline-separated tabular counts (`34` Siswa | `4` Album).
   - Right (`7fr`): Semantic `<dl>` for `Pengurus inti kelas` with handwritten `Caveat` names resting cleanly along the ruled lines.

### Inner Public Pages & Lint Scope (`/siswa`, `/galeri`, `/galeri/[slug]`, `/confess`)
- Automatically inherit the new warm cream dot-grid canvas, Cobalt primary accent, warm graphite muted ink, kraft subtle surface, and Polaroid/sticky-note styles from `globals.css`.
- Each page's top `<header>` is upgraded with `ScrapbookPageHeader` (preserving exact existing headings, search/filter bars, `StudentCard`, `AlbumCard`, `BalancedMasonry`, `ConfessWallClient`, and `ConfessCard` behavior).
- **Inner Card & Burn Semantic Alignment (Builder/Design Calls #2 & #3):**
  - **Burn 24h Vermilion consistency:** Preserve all countdown, modal, and reply behavior while migrating Burn-specific colors from Cobalt (`text-accent` / `border-accent`) to semantic Vermilion (`.burn-ink` / `.burn-border` / `.sticky-burn`) across `BurnCountdown.tsx`, `ConfessCard.tsx` (`"Pesan ini telah hangus"`), `CreateConfessModal.tsx` (Burn toggle/icon & validation error accent), and `ReplySection.tsx` (expired Burn banner).
  - **Non-Burn `ConfessCard` readability:** On `/confess`, non-Burn cards remain crisp soft-ivory prints (`bg-surface`) pinned with alternating pastel masking tape (`.washi-tape`, `.washi-tape-alt`, `.washi-tape-mint`) so long lists stay scannable and Burn 24h blush sticky notes stand out immediately; multi-color pastel sticky-note fills (`.sticky-yellow`, `.sticky-mint`, `.sticky-sky`, `.sticky-burn`) remain the Homepage's signature (`ConfessBand` & `ClassQuoteNote`).
  - **Clean Inner-Component Lint Sweep:** Update `BalancedMasonry.tsx` (replace inline `rgba` shadow with `polaroid-print` and remove `group-hover:scale-[1.02]` image zoom in favor of container border/lift), `ReplySection.tsx` (remove `font-mono` on `"balasan"` word label), and `DownloadCardModal.tsx` outer dialog chrome ONLY (replace inline `rgba` shadow with `modal-panel-shadow` and remove `font-mono` on `"/3 dipilih"` word text). **`src/components/confess/templates/*` remains 100% untouched** per Non-Goals.

---

## 6. Data Flow & Existing Contracts Preserved

- **No new database queries:** `getHomePageData()` in `src/lib/public-data.ts` already fetches `settings`, `students` (with `id, absent_number, full_name, nickname, role_title, quote, formal_photo_url, candid_photo_url`), `studentCount`, `albumCount`, `albums`, `recentConfesses` (limit 3), and `burnCount`.
- **Preserved props & test hooks:** All existing props on `StageSplitHero`, `StudentFilmstrip`, `FeaturedAlbums`, `ConfessBand`, `ColophonLedger`, `PublicNavbar`, and `PublicFooter` remain backward-compatible so every existing test in `tests/home.test.tsx`, `tests/students.test.tsx`, `tests/confess-ui.test.tsx`, and `tests/anti-slop-sweep.test.ts` continues to pass without weakening assertions.

---

## 7. Edge Cases, Failure Modes & Accessibility Matrix

| Scenario | Handling |
| :--- | :--- |
| **0 students or 0 quotes in DB** | `StudentFilmstrip` returns `null`; `ClassQuoteNote` returns `null` (no broken empty sticky note). |
| **Only 1 student has a quote** | `ClassQuoteNote` renders the single quote and hides/disables the `Acak kutipan` button so clicking doesn't appear broken. |
| **SSR Hydration Safety (`ClassQuoteNote`)** | Always starts at `index = 0` on both server and client; shuffle/advance only runs on click handler (`(prev + step) % list.length` or random index excluding `prev`). |
| **`hero_image_url` is `null`** | `HeroPolaroidStack` renders the clean `"Slot foto angkatan"` stand-in frame; if album photos exist, shows them in the stack cleanly. |
| **0 or 1 confess active** | `ConfessBand` renders its composed yellow sticky-note empty state (when 0) or single wide lead sticky note cleanly (when 1, without an empty right column). |
| **Mobile (`375px`) & Ultrawide (`1920px`)** | `SpiralSpine` hides below `xl` (`< 1280px`) so phones/tablets have 0 cramped gutter; container caps at `max-w-[1360px]`–`1440px`; `overflow-x: clip` on `html` & `body`; `TornPaperEdge` tiles seamlessly at any width. |
| **Reduced Motion (`prefers-reduced-motion: reduce`)** | Clothesline marquee stops completely, tilted elements straighten (`motion-reduce:transform-none`), transitions collapse to instant. |
| **Contrast on Cream, Kraft & Pastel Sticky Notes** | Deep navy-charcoal ink (`L 21%`) over cream (`L 96.6%`), kraft (`L 91.4%`), and pastel sticky notes (`L 94.4–95.8%`) exceeds WCAG AA (> 10:1 for primary text, > 5.5:1 for muted ink). |

---

## 8. Verification & Definition of Done

1. **Automated Design Lint (Hallmark):** `node <hallmark>/scripts/sloplint.mjs ... --genre playful` exits `0` with **`0 FAIL, 0 REFLEX`** across `src/app/globals.css`, `src/components/scrapbook/*`, `src/components/home/*`, `src/components/layout/Public*`, `src/components/students/StudentCard.tsx`, `src/components/gallery/AlbumCard.tsx`, `src/components/gallery/BalancedMasonry.tsx`, `src/components/gallery/LightboxModal.tsx`, `src/components/confess/ConfessCard.tsx`, `src/components/confess/BurnCountdown.tsx`, `src/components/confess/ReplySection.tsx`, and `src/components/confess/DownloadCardModal.tsx` (excluding `src/components/confess/templates/*`, which are static PNG export templates).
2. **Unit & Component Tests:** `npm test` passes 100% (existing 12 test suites + new unit tests verifying `ClassQuoteNote` initial render, cycling without repeating, empty-quotes fallback, and `TornPaperEdge` / `SpiralSpine` accessibility attributes).
3. **Production Build:** `npm run build` compiles with `0` TypeScript/ESLint errors and all 15 routes intact.
4. **Live Production Verification:** Push to `main`, confirm Vercel production deployment reaches `READY` (`0` error/fatal logs in `get_runtime_logs`), and verify live HTTP `200` responses plus OKLCH cream/kraft/cobalt/torn-edge CSS tokens and rendered HTML across `/`, `/siswa`, `/galeri`, `/galeri/[slug]`, `/confess`, and `/admin/login`.

---

## 9. Decisions Explicitly Left to the Builder

- Exact SVG path geometry of the repeating `160px` horizontal torn-paper mask tile (organic asymmetrical curve, ~14–18px height).
- Vertical spacing cadence and visual ring count of `SpiralSpine` along the desktop left margin.
- Exact next-quote selection algorithm in `ClassQuoteNote` (random non-repeating vs shuffled cycle) so long as initial render is deterministic (`index = 0`) and consecutive clicks never show the same quote when `quotes.length > 1`.
