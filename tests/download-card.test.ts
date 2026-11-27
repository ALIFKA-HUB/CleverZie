import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { toPng } from 'html-to-image';
import {
  toggleSelectedReply,
  getAdaptiveQuoteSize,
  generateBarcodeBars,
} from '@/lib/export/card-helpers';
import { exportCardToPng } from '@/lib/export/download-card';

vi.mock('html-to-image', () => ({
  toPng: vi.fn(),
}));

describe('download card helpers & PNG exporter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('awaits document.fonts.ready and calls toPng twice with pixelRatio 2 for Safari font warm-up', async () => {
    const events: string[] = [];
    let resolveFonts!: () => void;
    const fontsReady = new Promise<void>((resolve) => {
      resolveFonts = () => {
        events.push('fonts-ready');
        resolve();
      };
    });

    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: fontsReady },
    });

    const toPngMock = vi.mocked(toPng);
    toPngMock.mockImplementation(async () => {
      events.push('toPng');
      return 'data:image/png;base64,iVBORw0KGgo=';
    });

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const node = document.createElement('div');
    const exportPromise = exportCardToPng(node, 'cleverzie-confess');

    // Allow microtasks to settle before fonts.ready resolves
    await Promise.resolve();
    expect(toPngMock).not.toHaveBeenCalled();

    resolveFonts();
    await exportPromise;

    expect(events).toEqual(['fonts-ready', 'toPng', 'toPng']);
    expect(toPngMock).toHaveBeenCalledTimes(2);
    expect(toPngMock).toHaveBeenNthCalledWith(1, node, {
      pixelRatio: 2,
      cacheBust: true,
    });
    expect(toPngMock).toHaveBeenNthCalledWith(2, node, {
      pixelRatio: 2,
      cacheBust: true,
    });
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
  });
});
