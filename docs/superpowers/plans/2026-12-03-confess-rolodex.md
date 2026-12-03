# Confess Rolodex & Tear-Off Detail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static 3-card sticky-note layout in the homepage `Mading Confess` section (`ConfessBand`) with an interactive 3D CSS+SVG Desktop Rolodex (up to 6 confesses) that auto-flips, supports manual rotary knob and index-tab navigation, and tears a card off the rings into an in-place reading overlay on click.

**Architecture:** Raise the homepage confess fetch limit from 3 to 6 in `src/lib/public-data.ts`. Define all Rolodex hardware, paper, and 6 index-tab colors as OKLCH custom properties inside `:root` in `src/app/globals.css`, paired with CSS 3D flip and tear-off keyframes plus `prefers-reduced-motion` fallbacks. Split the UI cleanly into pure deck math (`src/components/home/rolodex-helpers.ts`), the torn-off in-place dialog (`src/components/home/ConfessRolodexModal.tsx`), and the 2-column interactive Rolodex section (`src/components/home/ConfessBand.tsx`).

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, `@phosphor-icons/react`, Vitest + React Testing Library.

## Global Constraints

- Zero new npm dependencies.
- All colors declared strictly inside `:root` in `src/app/globals.css` using OKLCH (zero literal colors outside `:root`).
- Hallmark Floor enforced: zero `transition: all`, zero eyebrows, zero tracked uppercase micro-labels, zero middle-dot chains, zero em/en-dashes (`—`/`–`) in `src/components` or `src/app/(public)`, zero `h-screen`/`100vw`, instant `:focus-visible`, `prefers-reduced-motion: reduce` fallback, `sloplint.mjs --genre playful` at `0 FAIL, 0 REFLEX`.
- Existing `/confess`, `/confess/[id]`, Supabase schema, and `/api/confess*` remain completely untouched.
- Existing `tests/home.test.tsx` assertions (`Untuk: Anak Pojok Belakang`, `1`, `pesan mau hangus`) must remain passing.

---

### Task 1: Homepage Confess Limit & Rolodex Deck Helpers

**Files:**
- Modify: `src/lib/public-data.ts:165-172`
- Create: `src/components/home/rolodex-helpers.ts`
- Test: `tests/confess-rolodex.test.tsx`

**Interfaces:**
- Consumes: `PublicConfess` from `@/types/database`
- Produces:
  - `ROLODEX_TAB_CLASSES: readonly string[]` (6 CSS classes `rolodex-tab-1` .. `rolodex-tab-6`)
  - `formatRolodexIndex(index: number): string` (1-based zero-padded `'01'`..`'06'`)
  - `stepRolodexIndex(current: number, delta: number, total: number): number`
  - `getTabOffsetPercent(index: number, total: number): number`

- [ ] **Step 1: Write the failing helper tests**

Create `tests/confess-rolodex.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest';
import {
  ROLODEX_TAB_CLASSES,
  formatRolodexIndex,
  stepRolodexIndex,
  getTabOffsetPercent,
} from '@/components/home/rolodex-helpers';

describe('rolodex-helpers', () => {
  it('formats 0-based index into 2-digit 1-based tab label', () => {
    expect(formatRolodexIndex(0)).toBe('01');
    expect(formatRolodexIndex(5)).toBe('06');
  });

  it('wraps index forward and backward cleanly', () => {
    expect(stepRolodexIndex(0, 1, 6)).toBe(1);
    expect(stepRolodexIndex(5, 1, 6)).toBe(0);
    expect(stepRolodexIndex(0, -1, 6)).toBe(5);
    expect(stepRolodexIndex(0, 1, 1)).toBe(0);
    expect(stepRolodexIndex(0, 1, 0)).toBe(0);
  });

  it('provides 6 distinct tab classes and bounded tab offsets', () => {
    expect(ROLODEX_TAB_CLASSES).toHaveLength(6);
    const offsets = [0, 1, 2, 3, 4, 5].map((i) => getTabOffsetPercent(i, 6));
    expect(offsets[0]).toBeGreaterThanOrEqual(4);
    expect(offsets[5]).toBeLessThanOrEqual(82);
    expect(offsets[5]).toBeGreaterThan(offsets[0]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/confess-rolodex.test.tsx`
Expected: FAIL because `@/components/home/rolodex-helpers` does not exist yet.

- [ ] **Step 3: Implement `rolodex-helpers.ts` and raise homepage limit to 6**

Create `src/components/home/rolodex-helpers.ts`:

```ts
export const ROLODEX_TAB_CLASSES = [
  'rolodex-tab-1',
  'rolodex-tab-2',
  'rolodex-tab-3',
  'rolodex-tab-4',
  'rolodex-tab-5',
  'rolodex-tab-6',
] as const;

export function formatRolodexIndex(index: number): string {
  return String(Math.max(0, index) + 1).padStart(2, '0');
}

export function stepRolodexIndex(
  current: number,
  delta: number,
  total: number
): number {
  if (total <= 1) return 0;
  return ((current + delta) % total + total) % total;
}

export function getTabOffsetPercent(index: number, total: number): number {
  if (total <= 1) return 8;
  const clamped = Math.min(Math.max(index, 0), total - 1);
  const minLeft = 6;
  const maxLeft = 76;
  return Math.round(minLeft + (clamped / (total - 1)) * (maxLeft - minLeft));
}
```

In `src/lib/public-data.ts`, change `.limit(3)` on `public_confesses` (line 171) to `.limit(6)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/confess-rolodex.test.tsx`
Expected: PASS (3/3).

- [ ] **Step 5: Commit**

```bash
git add src/lib/public-data.ts src/components/home/rolodex-helpers.ts tests/confess-rolodex.test.tsx
git commit -m "feat(home): add rolodex helpers and fetch 6 homepage confesses"
```

---

### Task 2: Rolodex OKLCH Tokens, 3D Flip & Tear-Off Styles

**Files:**
- Modify: `src/app/globals.css` (`:root` block + new Rolodex utility & animation section + `prefers-reduced-motion` block)

**Interfaces:**
- Produces CSS classes consumed by `ConfessBand.tsx` and `ConfessRolodexModal.tsx`:
  - `.rolodex-tab-1` .. `.rolodex-tab-6`
  - `.rolodex-stage`, `.rolodex-deck`, `.rolodex-card-paper`, `.rolodex-card-back`
  - `.rolodex-spindle`, `.rolodex-knob`, `.rolodex-ring`
  - `.rolodex-flip-forward`, `.rolodex-flip-backward`, `.rolodex-card-tearing`
  - `.rolodex-torn-sheet`, `.rolodex-modal-enter`

- [ ] **Step 1: Add `:root` OKLCH tokens for Rolodex hardware, paper faces, and 6 pastel/warm index tabs**

Inside `:root` in `src/app/globals.css` (right after `--clothespin-spring`):

```css
  /* Desktop Rolodex hardware, paper faces, and 6 index tab tints */
  --rolodex-spindle: oklch(24% 0.016 256);
  --rolodex-spindle-mid: oklch(36% 0.014 256);
  --rolodex-spindle-shine: oklch(58% 0.012 256);
  --rolodex-knob: oklch(20% 0.014 256);
  --rolodex-knob-ridge: oklch(34% 0.012 256);
  --rolodex-wire: oklch(38% 0.014 256);
  --rolodex-wire-shine: oklch(70% 0.012 256);
  --rolodex-ring: oklch(74% 0.010 256);
  --rolodex-ring-edge: oklch(34% 0.014 256);
  --rolodex-card-front: oklch(97.6% 0.010 85);
  --rolodex-card-back: oklch(91.5% 0.026 82);
  --rolodex-card-edge: oklch(81% 0.024 80);
  --rolodex-shadow: oklch(20% 0.020 74 / 0.22);
  --rolodex-tab-1: oklch(68% 0.145 28);
  --rolodex-tab-2: oklch(84% 0.115 92);
  --rolodex-tab-3: oklch(81% 0.068 148);
  --rolodex-tab-4: oklch(76% 0.088 242);
  --rolodex-tab-5: oklch(81% 0.075 10);
  --rolodex-tab-6: oklch(78% 0.105 74);
```

- [ ] **Step 2: Add Rolodex 3D classes, tear-off keyframes, and `prefers-reduced-motion` overrides in `src/app/globals.css`**

Append the Rolodex styles (using only `transform` and `opacity` in animations, never `transition: all`):

```css
/* Desktop Rolodex confess widget */
.rolodex-stage {
  perspective: 1200px;
}

.rolodex-deck {
  transform-style: preserve-3d;
  transform: rotateY(-8deg) rotateX(4deg);
}

.rolodex-card-paper {
  background-color: var(--rolodex-card-front);
  border: 1px solid var(--rolodex-card-edge);
  box-shadow:
    0 1px 0 var(--color-surface) inset,
    0 10px 22px -14px var(--rolodex-shadow);
}

.rolodex-card-back {
  background-color: var(--rolodex-card-back);
  border: 1px solid var(--rolodex-card-edge);
  box-shadow: 0 12px 24px -14px var(--rolodex-shadow);
}

.rolodex-spindle {
  background: linear-gradient(
    180deg,
    var(--rolodex-spindle-mid) 0%,
    var(--rolodex-spindle-shine) 22%,
    var(--rolodex-spindle) 56%,
    var(--rolodex-knob) 100%
  );
  box-shadow: 0 8px 16px -6px var(--rolodex-shadow);
}

.rolodex-knob {
  background: repeating-linear-gradient(
    180deg,
    var(--rolodex-knob) 0px,
    var(--rolodex-knob) 3px,
    var(--rolodex-knob-ridge) 3px,
    var(--rolodex-knob-ridge) 5px
  );
  border: 1px solid var(--rolodex-spindle-mid);
  box-shadow: 0 6px 14px -4px var(--rolodex-shadow);
  transition:
    transform var(--dur-micro) var(--ease-out),
    box-shadow var(--dur-micro) var(--ease-out);
}

.rolodex-knob:hover {
  transform: scale(1.06);
}

.rolodex-knob:active {
  transform: scale(0.95);
}

.rolodex-ring {
  border: 2.5px solid var(--rolodex-ring-edge);
  background: linear-gradient(
    90deg,
    var(--rolodex-ring-edge),
    var(--rolodex-ring),
    var(--rolodex-ring-edge)
  );
  box-shadow: 0 2px 5px var(--rolodex-shadow);
}

.rolodex-tab-1 { background-color: var(--rolodex-tab-1); color: var(--color-ink); }
.rolodex-tab-2 { background-color: var(--rolodex-tab-2); color: var(--color-ink); }
.rolodex-tab-3 { background-color: var(--rolodex-tab-3); color: var(--color-ink); }
.rolodex-tab-4 { background-color: var(--rolodex-tab-4); color: var(--color-ink); }
.rolodex-tab-5 { background-color: var(--rolodex-tab-5); color: var(--color-ink); }
.rolodex-tab-6 { background-color: var(--rolodex-tab-6); color: var(--color-ink); }

@keyframes rolodex-flip-down {
  0% {
    transform: rotateX(0deg);
    opacity: 1;
  }
  55% {
    transform: rotateX(-95deg);
    opacity: 0.94;
  }
  100% {
    transform: rotateX(-176deg);
    opacity: 0.15;
  }
}

@keyframes rolodex-flip-up {
  0% {
    transform: rotateX(-176deg);
    opacity: 0.15;
  }
  45% {
    transform: rotateX(-85deg);
    opacity: 0.94;
  }
  100% {
    transform: rotateX(0deg);
    opacity: 1;
  }
}

@keyframes rolodex-tear-off {
  0% {
    transform: translateY(0) rotate(0deg) scale(1);
    opacity: 1;
  }
  38% {
    transform: translateY(-18px) rotate(-2.5deg) scale(1.02);
    opacity: 1;
  }
  100% {
    transform: translateY(-76px) rotate(-5deg) scale(1.06);
    opacity: 0;
  }
}

@keyframes rolodex-modal-land {
  0% {
    transform: translateY(28px) rotate(-2.5deg) scale(0.92);
    opacity: 0;
  }
  100% {
    transform: translateY(0) rotate(-0.6deg) scale(1);
    opacity: 1;
  }
}

.rolodex-flip-forward {
  transform-origin: bottom center;
  backface-visibility: hidden;
  animation: rolodex-flip-down 460ms var(--ease-out) forwards;
}

.rolodex-flip-backward {
  transform-origin: bottom center;
  backface-visibility: hidden;
  animation: rolodex-flip-up 460ms var(--ease-out) forwards;
}

.rolodex-card-tearing {
  transform-origin: bottom center;
  animation: rolodex-tear-off 360ms var(--ease-out) forwards;
}

.rolodex-modal-enter {
  animation: rolodex-modal-land 300ms var(--ease-out) forwards;
}

/* Punched T-slot ring notches on the bottom edge of a torn-off Rolodex card */
.rolodex-torn-sheet {
  background-color: var(--rolodex-card-front);
  border: 1px solid var(--rolodex-card-edge);
  box-shadow: 0 24px 48px -18px var(--shadow-paper);
}
```

And inside `@media (prefers-reduced-motion: reduce)`:

```css
  .rolodex-flip-forward,
  .rolodex-flip-backward,
  .rolodex-card-tearing,
  .rolodex-modal-enter {
    animation: none;
  }
```

- [ ] **Step 3: Run `sloplint` on `src/app/globals.css`**

Run: `node "C:\Users\ASUS\.gemini\config\skills\hallmark\scripts\sloplint.mjs" src/app/globals.css --genre playful`
Expected: `0 FAIL, 0 REFLEX, 0 WARN`.

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css
git commit -m "style(rolodex): add OKLCH tokens, 3D flip and tear-off keyframes"
```

---

### Task 3: `ConfessRolodexModal.tsx` & Interactive 3D `ConfessBand.tsx`

**Files:**
- Create: `src/components/home/ConfessRolodexModal.tsx`
- Modify: `src/components/home/ConfessBand.tsx`
- Test: `tests/confess-rolodex.test.tsx`

**Interfaces:**
- `ConfessRolodexModalProps`:
  - `confess: PublicConfess`
  - `cardIndex: number`
  - `totalCards: number`
  - `tabClass: string`
  - `onClose: () => void`
- `ConfessBandProps` (unchanged public signature for `src/app/(public)/page.tsx` and `tests/home.test.tsx`):
  - `confesses: PublicConfess[]`
  - `burnCount: number`
  - `isConfessOpen: boolean`

- [ ] **Step 1: Add component interaction tests to `tests/confess-rolodex.test.tsx`**

Append tests covering:
1. Renders 2-column Rolodex with counter `01 / 03`, active card `Untuk: ...`, and 3 index tabs.
2. Clicking next/prev rotary knob buttons updates active card and counter (`01 / 03` → `02 / 03` → `01 / 03`).
3. Clicking index tab `03` jumps directly to card 3.
4. Clicking the active card triggers tear-off and opens the in-place `role="dialog"` with full message, reply count, and `"Buka utas & balas"` link pointing to `/confess/<id>`, and pressing `Escape` closes it.
5. Empty state when `confesses` is empty still renders `"Belum ada pesan yang ditempel hari ini."` and `"Tulis Pesan Pertama"`.

- [ ] **Step 2: Run test to verify new tests fail**

Run: `npx vitest run tests/confess-rolodex.test.tsx`
Expected: FAIL on the new `ConfessBand` Rolodex assertions.

- [ ] **Step 3: Create `src/components/home/ConfessRolodexModal.tsx`**

Build the accessible torn-off card overlay:
- Backdrop scrim (`modal-scrim`) clicking outside closes.
- `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing to the `Untuk: ...` heading.
- Top index tab badge showing `01`..`06` in the card's matching tab color + close button (`aria-label="Tutup kartu confess"`).
- Full un-clamped message, optional burn badge (`Mode hangus`), reply count, and primary link `"Buka utas & balas"` (`href={`/confess/${confess.id}`}`) styled with `btn-primary-zine`.
- Bottom edge SVG showing the 2 **torn/punched Rolodex ring notches** (T-slots ripped open at the bottom margin) so the card visibly looks pulled straight off the metal rings.
- `Escape` key handler + body scroll lock cleanup.

- [ ] **Step 4: Refactor `src/components/home/ConfessBand.tsx` into the 3D Rolodex**

Build `ConfessBand.tsx` (`'use client'`):
- Preserve empty state when `confesses.length === 0`.
- Left column: `Mading Confess` heading, subcopy, optional `burnCount` badge (`{burnCount}` + `pesan mau hangus`), live index row (`{formatRolodexIndex(activeIndex)} / {formatRolodexIndex(deck.length - 1)}` + `{activeConfess.to_name}`), and `Buka Ruang Confess` (`btn-quiet-zine`).
- Right column: 3D Rolodex stage (`.rolodex-stage > .rolodex-deck`):
  - **SVG wire cradle stand** (continuous gunmetal front loop + rear support legs + soft cast floor shadow).
  - **Upper card stack:**
    - Peeking back cards behind the active card with staggered colored index tabs (`01`–`06`) that are clickable `<button>` elements to jump to any card.
    - Active front card (`<button>` / interactive card face) with its colored top tab, `Untuk: {activeConfess.to_name}`, burn badge if `is_burn`, quoted message (`line-clamp-4`), reply count, and subtle `"Tarik untuk baca"` cue.
    - Flipping ghost overlay card when transitioning (`rolodex-flip-forward` / `rolodex-flip-backward`).
    - When `isTearing` is true, applies `.rolodex-card-tearing` for 340ms (or 0ms under `prefers-reduced-motion`) before opening `ConfessRolodexModal`.
  - **Central horizontal spindle + 2 knurled rotary knob `<button>`s** (left knob = previous card, right knob = next card) + **2 metallic silver binding rings** clamping the cards around the spindle.
  - **Lower flipped-down card deck** (warm parchment `.rolodex-card-back` sheets with inverted colored tabs peeking along the bottom edge).
- Auto-flip `setInterval` (~4200ms) that automatically pauses when: `deck.length <= 1`, pointer hovers the Rolodex, focus is inside the Rolodex, `isTearing`, `openedConfess !== null`, or `prefers-reduced-motion: reduce`.

- [ ] **Step 5: Run tests to verify all pass**

Run: `npx vitest run tests/confess-rolodex.test.tsx tests/home.test.tsx tests/anti-slop-sweep.test.ts`
Expected: PASS across all 3 suites.

- [ ] **Step 6: Commit**

```bash
git add src/components/home/ConfessRolodexModal.tsx src/components/home/ConfessBand.tsx tests/confess-rolodex.test.tsx
git commit -m "feat(home): redesign ConfessBand as 3D Rolodex with tear-off detail modal"
```

---

### Task 4: Full Verification, Build, Deploy & Live Visual Check

**Files:**
- Verify: `src/app/globals.css`, `src/components/home/ConfessBand.tsx`, `src/components/home/ConfessRolodexModal.tsx`, `src/components/home/rolodex-helpers.ts`, `src/lib/public-data.ts`

- [ ] **Step 1: Run `sloplint` on all modified/created UI files**

Run:
```powershell
node "C:\Users\ASUS\.gemini\config\skills\hallmark\scripts\sloplint.mjs" src/app/globals.css src/components/home/ConfessBand.tsx src/components/home/ConfessRolodexModal.tsx --genre playful
```
Expected: `0 FAIL, 0 REFLEX, 0 WARN`.

- [ ] **Step 2: Run full test suite and production build**

Run:
```powershell
npm test
npm run build
```
Expected: All tests pass and Next.js production build exits 0.

- [ ] **Step 3: Push to `main` and verify live deployment visually**

Push to `origin main`, wait for Vercel deployment `READY`, and inspect `https://cleverzie.vercel.app` (desktop `1440×900` + mobile `390×844`) with the browser subagent to confirm the 3D Rolodex visual fidelity, flip interaction, tear-off overlay, and zero horizontal overflow or console errors.
