export type CardRatio = '9:16' | '1:1';
export type CardTemplateId = 'editorial' | 'receipt' | 'letter';
export type QuoteSize = 'lg' | 'md' | 'sm';

export const CARD_DIMENSIONS: Record<CardRatio, { width: number; height: number }> =
  {
    '9:16': { width: 540, height: 960 },
    '1:1': { width: 540, height: 540 },
  };

/**
 * Toggles a reply ID in the selected list while enforcing a strict maximum of 3.
 */
export function toggleSelectedReply(
  current: string[],
  replyId: string
): string[] {
  if (current.includes(replyId)) {
    return current.filter((id) => id !== replyId);
  }
  if (current.length >= 3) {
    return current;
  }
  return [...current, replyId];
}

/**
 * Chooses quote typography scale based on message length, canvas ratio, and reply count.
 */
export function getAdaptiveQuoteSize(
  charCount: number,
  ratio: CardRatio,
  replyCount: number
): QuoteSize {
  if (ratio === '1:1') {
    if (charCount > 220 || replyCount >= 3 || (charCount > 140 && replyCount >= 2)) {
      return 'sm';
    }
    if (charCount > 110 || replyCount >= 1) {
      return 'md';
    }
    return 'lg';
  }

  if (charCount > 320 || (charCount > 240 && replyCount >= 3)) {
    return 'sm';
  }
  if (charCount > 150 || replyCount >= 2) {
    return 'md';
  }
  return 'lg';
}

/**
 * Generates deterministic barcode bar widths (>= 24 bars) from a confess ID.
 */
export function generateBarcodeBars(seedId: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i++) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const barCount = 32;
  const bars: number[] = [];
  for (let i = 0; i < barCount; i++) {
    hash ^= (i + 1) * 0x9e3779b9;
    hash = Math.imul(hash, 16777619);
    const width = (Math.abs(hash) % 4) + 1;
    bars.push(width);
  }
  return bars;
}

/**
 * Formats a deterministic short receipt number from a confess ID.
 */
export function formatReceiptNumber(seedId: string): string {
  const clean = seedId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 8) || 'CLVZ0001';
}

/**
 * Formats an ISO date string into Indonesian date display for exported cards.
 */
export function formatCardDate(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) {
    return 'Arsip 2026/2027';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

/**
 * Formats the WIB time label shown inside the Burn After Reading stamp.
 */
export function formatBurnStampTime(date: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `Pukul ${formatted.replace('.', ':')} WIB`;
}
