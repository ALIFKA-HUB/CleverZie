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
  return (((current + delta) % total) + total) % total;
}

export function getTabOffsetPercent(index: number, total: number): number {
  if (total <= 1) return 8;
  const clamped = Math.min(Math.max(index, 0), total - 1);
  const minLeft = 6;
  const maxLeft = 76;
  return Math.round(minLeft + (clamped / (total - 1)) * (maxLeft - minLeft));
}
