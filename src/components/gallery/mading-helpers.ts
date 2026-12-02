export interface MadingCardPosition {
  x: number;
  y: number;
  z: number;
  rotate: number;
}

export type MadingLayoutMap = Record<string, MadingCardPosition>;

const COLUMN_X = [4, 36.5, 69] as const;
const X_JITTER = [-1.4, 1.1, -0.9, 1.3, -1.1, 0.8] as const;
const ROW_STAGGER = [0, 22, 10] as const;
const CARD_TILTS = [-2.2, 1.8, -1.2, 2.0, -1.6, 1.3] as const;

const MIN_X_PCT = 1;
const MAX_X_PCT = 72;
const MIN_Y_PX = 18;
const ROW_PITCH_PX = 435;

export function getMadingStorageKey(albumSlug: string): string {
  return `cleverzie:mading:v2:${albumSlug}`;
}

export function computeBoardHeight(photoCount: number): number {
  const rows = Math.max(1, Math.ceil(photoCount / 3));
  return Math.max(520, rows * ROW_PITCH_PX + 100);
}

export function clampMadingPosition(
  x: number,
  y: number,
  boardHeight: number
): { x: number; y: number } {
  const maxY = Math.max(120, boardHeight - 230);
  return {
    x: Math.round(Math.min(MAX_X_PCT, Math.max(MIN_X_PCT, x)) * 10) / 10,
    y: Math.round(Math.min(maxY, Math.max(MIN_Y_PX, y))),
  };
}

export function computeInitialMadingLayout(
  photoIds: string[]
): MadingLayoutMap {
  const boardHeight = computeBoardHeight(photoIds.length);
  const layout: MadingLayoutMap = {};

  photoIds.forEach((id, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const rawX = COLUMN_X[col] + X_JITTER[index % X_JITTER.length];
    const rawY = 34 + row * ROW_PITCH_PX + ROW_STAGGER[col];
    const clamped = clampMadingPosition(rawX, rawY, boardHeight);

    layout[id] = {
      x: clamped.x,
      y: clamped.y,
      z: index + 1,
      rotate: CARD_TILTS[index % CARD_TILTS.length],
    };
  });

  return layout;
}

export function bringCardToFront(
  layout: MadingLayoutMap,
  id: string
): MadingLayoutMap {
  const target = layout[id];
  if (!target) return layout;

  let maxZ = 0;
  for (const item of Object.values(layout)) {
    if (item.z > maxZ) maxZ = item.z;
  }

  if (target.z === maxZ && maxZ > 0) return layout;

  return {
    ...layout,
    [id]: {
      ...target,
      z: maxZ + 1,
    },
  };
}

export function loadSavedMadingLayout(
  albumSlug: string,
  photoIds: string[],
  boardHeight: number
): MadingLayoutMap | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getMadingStorageKey(albumSlug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, Partial<MadingCardPosition>>;
    if (!parsed || typeof parsed !== 'object') return null;

    const fallback = computeInitialMadingLayout(photoIds);
    const merged: MadingLayoutMap = {};
    let matchedAny = false;

    for (const id of photoIds) {
      const saved = parsed[id];
      const base = fallback[id];
      if (
        saved &&
        typeof saved.x === 'number' &&
        Number.isFinite(saved.x) &&
        typeof saved.y === 'number' &&
        Number.isFinite(saved.y)
      ) {
        matchedAny = true;
        const clamped = clampMadingPosition(saved.x, saved.y, boardHeight);
        merged[id] = {
          x: clamped.x,
          y: clamped.y,
          z:
            typeof saved.z === 'number' && Number.isFinite(saved.z)
              ? Math.max(1, Math.round(saved.z))
              : base.z,
          rotate:
            typeof saved.rotate === 'number' && Number.isFinite(saved.rotate)
              ? saved.rotate
              : base.rotate,
        };
      } else {
        merged[id] = base;
      }
    }

    return matchedAny ? merged : null;
  } catch {
    return null;
  }
}

export function saveMadingLayout(
  albumSlug: string,
  layout: MadingLayoutMap
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getMadingStorageKey(albumSlug),
      JSON.stringify(layout)
    );
  } catch {
    // Ignore storage quota or private-browsing errors cleanly.
  }
}

export function clearSavedMadingLayout(albumSlug: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getMadingStorageKey(albumSlug));
  } catch {
    // Ignore storage access errors cleanly.
  }
}
