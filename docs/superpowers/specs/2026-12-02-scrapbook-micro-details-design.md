# Design Specification — Cleverzie '27 Scrapbook Paper-Cutouts & Per-Section Imprint Details

**Date:** 2026-12-02  
**Project:** Cleverzie '27 (`XII PPLG - RPL 1 · Angkatan 2026/2027`)  
**Status:** Implemented — Verified  
**Scope Size:** Feature (2 new modular scrapbook primitives, CSS torn-scrap/imprint tokens in `globals.css`, unique per-sheet paper cutouts & PPLG/RPL-blended imprints across all 5 Homepage sheets, plus subtle header motifs on `/siswa`, `/galeri`, `/confess`)

---

## 1. Intent & Why

The Warm Cream Torn-Paper Spiral Scrapbook redesign (`ab58b05`) established the warm dot-grid paper, kraft gallery sheet, lined notebook ledger, and desktop spiral spine. However, on closer inspection, torn-paper seams currently appear only at three horizontal band borders, leaving the interior of each paper sheet feeling slightly bare.

The goal of this polish pass is to make every sheet feel tactile, handcrafted, and distinct by combining:
1. **Richer layered paper-cutout accents (`potongan kertas`):** ragged torn paper scraps (kraft, lined notebook paper, cream, pastel memo slips), vintage Polaroid *photo corners*, paperclips, and a perforated ticket-stub edge for *Arsip Aib*.
2. **Unique subtle imprinted object motifs (`jiplakan objek`):** low-opacity ink rubber-stamps, thin-line object tracings, and a soft coffee-cup ring stain pressed directly onto the paper surface — blending school yearbook nostalgia with **PPLG/RPL** class identity so every section tells a different visual story without competing with photos or copy.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Unmistakable Layered Cutout Feel:** Every major Homepage sheet has visible torn paper cutouts peeking from behind cards, Polaroids, or sheet corners — never flat plain rectangles where paper scraps belong.
2. **Distinct Visual Identity Per Sheet:** All 5 Homepage sheets plus the 3 main inner-page headers (`/siswa`, `/galeri`, `/confess`) carry their own unique combination of paper-cutout accents and PPLG/RPL + school-nostalgia imprints.
3. **Subtlety & Readability First (Merged Option A + B):** Object imprints stay at low ink opacity (`11%–15%`) so headlines, prose, and Polaroid faces remain the undisputed focal point; layered paper cutouts provide controlled warm-kraft and pastel *collage* contrast.
4. **Strict Hallmark & Responsive Craft:** Zero literal colors outside `:root`, every decorative node marked `aria-hidden="true"` and `pointer-events-none`, zero `<svg>` elements ≥ `120px`, `0` horizontal overflow from `320px` to `1920px`, full `prefers-reduced-motion` compliance, and `sloplint.mjs --genre playful` at **`0 FAIL, 0 REFLEX`**.

### Non-Goals
- Zero changes to Supabase tables, RLS, Storage, API routes, `/admin/*`, or `DownloadCardModal` PNG export templates.
- Zero new npm dependencies (uses existing `@phosphor-icons/react/dist/ssr` and pure CSS masks/tokens).
- No interactive drag/click behavior on decorative scraps or imprints (pure visual craft, zero tap-target noise).

### Anti-Goals
- Clipping or tearing the edges of actual student/album `<img>` photographs (photos remain clean Polaroid prints).
- Decorative imprints overlapping body text at high contrast or crowding `< 640px` mobile screens.
- Tracked uppercase micro-labels inside rubber stamps (stamp text uses handwritten `Caveat` or clean untracked sentence/title case).
- Em-dashes (`—`) or en-dashes (`–`) in any public component or page file.

---

## 3. Selected Architecture (Approach 1)

**Modular Scrapbook Primitives: CSS Torn Masks + Phosphor Ink Imprints + CSS Rubber Stamps**

- Add two small, declarative primitives in `src/components/scrapbook/` (`TornScrap.tsx` and `PaperImprint.tsx`) backed by tokenized CSS masks and ink opacities in `src/app/globals.css`.
- Keeps inline JSX clean across all 5 Homepage components and `ScrapbookPageHeader`, guarantees consistent thin-line geometry from `@phosphor-icons/react/dist/ssr` (all icons `< 96px`, avoiding Gate 80 large-SVG penalties), and ensures every decorative color is controlled centrally from `:root` OKLCH tokens.

---

## 4. Token & CSS Additions (`src/app/globals.css`)

All new color values live exclusively inside `:root`:

| Token | Value (OKLCH) | Purpose |
| :--- | :--- | :--- |
| `--scrap-kraft` | `oklch(88.2% 0.036 78)` | Deeper warm kraft paper clipping visible over both cream & subtle kraft sheets |
| `--scrap-kraft-edge` | `oklch(76.5% 0.032 76)` | Soft paper edge hairline for kraft clippings |
| `--imprint-ink` | `oklch(21% 0.026 256 / 0.11)` | Subtle charcoal fountain-pen imprint |
| `--imprint-accent` | `oklch(47.5% 0.195 262 / 0.14)` | Subtle cobalt school-ink stamp |
| `--imprint-kraft` | `oklch(34% 0.038 72 / 0.14)` | Subtle warm sepia imprint for kraft paper |
| `--imprint-burn` | `oklch(52.5% 0.185 28 / 0.15)` | Subtle vermilion postmark ink |
| `--coffee-stain-ring` | `oklch(40% 0.072 62 / 0.15)` | Outer coffee-cup rim stain on lined notebook |
| `--coffee-stain-wash` | `oklch(46% 0.065 65 / 0.05)` | Ultra-soft inner coffee-cup tint |
| `--photo-corner` | `oklch(24% 0.026 256 / 0.85)` | Classic dark-ink Polaroid photo mount corners |

New CSS utility classes (zero color literals outside `:root`, zero `fill` attributes inside SVG mask data URIs):
- `.scrap-kraft` — fills with `var(--scrap-kraft)` + soft drop shadow token.
- `.torn-scrap-card` — 4-sided organically torn rectangular paper mask (`mask-image` SVG `viewBox="0 0 240 160"`).
- `.torn-scrap-strip` — horizontal hand-torn paper strip mask (`viewBox="0 0 240 60"`).
- `.torn-scrap-corner` — torn diagonal corner scrap mask (`viewBox="0 0 120 120"`).
- `.ticket-stub-edge` — perforated left/right semicircular notch mask for the *Arsip Aib* ticket strip.
- `.photo-corner-tl`, `.photo-corner-tr`, `.photo-corner-bl`, `.photo-corner-br` — classic vintage triangular photo mount corners applied to decorative `<span>` overlays on Polaroid margins (never on `<img>`).
- `.coffee-ring-imprint` — pure CSS double-ring organic coffee stain using `border`, `box-shadow`, and `radial-gradient` (zero `<svg>`).
- `.rubber-stamp-ring` — dashed circular rubber stamp ring using `font-hand` text inside.
- `.imprint-ink`, `.imprint-accent`, `.imprint-kraft`, `.imprint-burn` — ink color helpers.

---

## 5. New Modular Primitives (`src/components/scrapbook/`)

### 5.1 `TornScrap.tsx`
- **`TornScrap({ variant, paper, className })`**:
  - `variant`: `'card' | 'strip' | 'corner'`
  - `paper`: `'kraft' | 'paper' | 'surface' | 'lined' | 'yellow' | 'mint' | 'sky' | 'burn'` (default `'kraft'`)
  - Always renders `<div aria-hidden="true" className="pointer-events-none select-none motion-reduce:transform-none ...">` with `data-scrap-variant={variant}`.
- **`PhotoCorners({ corners })`**:
  - `corners`: `'diagonal' | 'all'` (default `'diagonal'`)
  - Renders small `16px × 16px` triangular mount corners (`aria-hidden="true"`, `pointer-events-none`) snapped to the outer margin corners of a Polaroid print frame.

### 5.2 `PaperImprint.tsx`
- **`PaperImprint({ motif, className })`**:
  - Imports thin/light context-free SSR icons from `@phosphor-icons/react/dist/ssr` (`Camera`, `BracketsCurly`, `GitBranch`, `Keyboard`, `Paperclip`, `FilmStrip`, `FloppyDisk`, `EnvelopeOpen`, `TerminalWindow`, `Laptop`, `Ticket`, `Code`), all strictly `≤ 88px`.
  - Every root container carries `aria-hidden="true"`, `pointer-events-none select-none`, `data-imprint-motif={motif}`, and `motion-reduce:transform-none`.

---

## 6. Unique Per-Sheet Placement Map

| Sheet / Page | File(s) | Paper Cutout Accents (`potongan kertas`) | Unique Object Imprints (`jiplakan objek` — School + PPLG/RPL) |
| :--- | :--- | :--- | :--- |
| **Sheet 1: Hero / Sampul** | `StageSplitHero.tsx`, `HeroPolaroidStack.tsx` | Layered `<TornScrap variant="card" paper="kraft" />` + `<TornScrap variant="strip" paper="lined" />` behind Polaroid stack; `<PhotoCorners corners="diagonal" />` on main Polaroid; tucked sky corner scrap behind yellow count note | `hero-code-camera`: Cobalt `BracketsCurly` (72px) + ink `Camera` (84px) + subtle CSS viewfinder corner ticks pressed onto cream dot-grid corners |
| **Sheet 2: 34 Siswa** | `StudentFilmstrip.tsx`, `ClassQuoteNote.tsx` | Layered `<TornScrap variant="card" paper="lined" />` peeking behind `ClassQuoteNote` + `Paperclip` clasp at top-right of quote note + small kraft strip near header | `students-git-keys`: Ink `GitBranch` (80px) near top-right sheet edge + `Keyboard` (76px) near lower-left margin beside quote note |
| **Sheet 3: Galeri Kraft** | `FeaturedAlbums.tsx` | Replace plain rectangular backing layers behind lead album with `<TornScrap variant="card" paper="paper" />` & `<TornScrap variant="card" paper="lined" />`; `<PhotoCorners corners="diagonal" />` on lead Polaroid; `.ticket-stub-edge` perforated ticket styling on *Arsip Aib* strip | `gallery-film-floppy`: Warm sepia `FilmStrip` (86px) + retro `FloppyDisk` (76px) pressed onto the kraft sheet margins |
| **Sheet 4: Mading Confess** | `ConfessBand.tsx` | Layered `<TornScrap variant="card" paper="kraft" />` & `<TornScrap variant="strip" paper="sky" />` peeking underneath lead sticky note + diagonal bottom-right masking tape corner | `confess-post-terminal`: Ink `EnvelopeOpen` (82px) + cobalt `TerminalWindow` (72px) + circular vermilion CSS postmark (`XII PPLG` / `'27`) |
| **Sheet 5: Buku Bergaris Kredit** | `ColophonLedger.tsx` | `<TornScrap variant="corner" paper="kraft" />` tucked at bottom-right corner of ledger + yellow torn memo tab peeking at top-right margin | `ledger-coffee-laptop`: Pure CSS `.coffee-ring-imprint` (night-coding coffee stain) on bottom-left lined margin + subtle `Laptop` (74px) + circular cobalt seal (`Cleverzie` / `RPL 1`) |
| **Header `/siswa`** | `ScrapbookPageHeader.tsx`, `siswa/page.tsx` | Tucked `<TornScrap variant="strip" paper="mint" />` at top-right header edge | `header-siswa`: `Keyboard` (62px) + `Paperclip` (34px) |
| **Header `/galeri`** | `ScrapbookPageHeader.tsx`, `galeri/page.tsx` | Tucked `<TornScrap variant="strip" paper="kraft" />` at top-right header edge | `header-galeri`: `FilmStrip` (64px) + `Ticket` (42px) |
| **Header `/confess`** | `ScrapbookPageHeader.tsx`, `confess/page.tsx` | Tucked `<TornScrap variant="strip" paper="yellow" />` at top-right header edge | `header-confess`: `EnvelopeOpen` (62px) + `Code` (42px) |

All sections wrapping positioned cutouts/imprints use `relative overflow-x-clip` so angled cutouts near edges never trigger horizontal scrolling while preserving vertical tape overhangs. On small screens (`< 640px`), background margin imprints scale down or hide gracefully (`hidden sm:block`) so mobile views remain uncluttered.

---

## 7. Verification Plan

1. **Automated Unit Tests (`tests/scrapbook-primitives.test.tsx` + `tests/anti-slop-sweep.test.ts`):**
   - Verify `TornScrap` and `PhotoCorners` render `aria-hidden="true"` and expected mask/paper classes.
   - Verify every `PaperImprint` motif preset renders `aria-hidden="true"` with `data-imprint-motif` and never injects focusable elements.
   - Verify `ScrapbookPageHeader` supports optional `motif` (`siswa` | `galeri` | `confess`) while preserving backward compatibility when omitted.
   - Verify `npm test` passes 100% across all test suites.
2. **Hallmark Compliance:**
   - Run `sloplint.mjs --genre playful` across `src/app/globals.css`, `src/components/scrapbook/*`, `src/components/home/*`, and modified public pages -> must report **`0 FAIL, 0 REFLEX`**.
3. **Production Build & Live Deployment Check:**
   - `npm run build` exits `0` with all 15 routes compiled cleanly.
   - Push to `origin main`, wait for Vercel production deploy `READY`, verify `get_runtime_logs` has `0` errors, and confirm live HTTP `200` + new CSS classes (`.torn-scrap-card`, `.coffee-ring-imprint`, `.photo-corner-tl`) on `https://cleverzie.vercel.app`.
