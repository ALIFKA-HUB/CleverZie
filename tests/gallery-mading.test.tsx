import { beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { GalleryMadingPhoto } from '@/lib/public-data';
import {
  bringCardToFront,
  clampMadingPosition,
  clearSavedMadingLayout,
  computeBoardHeight,
  computeInitialMadingLayout,
  loadSavedMadingLayout,
  saveMadingLayout,
} from '@/components/gallery/mading-helpers';
import { GalleryMadingBoard } from '@/components/gallery/GalleryMadingBoard';

const makePhoto = (
  index: number,
  category: GalleryMadingPhoto['album_category'] = 'acara'
): GalleryMadingPhoto => ({
  id: `photo-${index}`,
  album_id: `album-${category}`,
  album_title: `Album ${category}`,
  album_category: category,
  image_url: `/uploads/photo-${index}.webp`,
  caption: `Momen kelas ${index}`,
  width: 1200,
  height: 900,
  sort_order: index,
  created_at: '2026-11-30T00:00:00Z',
});

describe('mading layout helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('computes deterministic initial positions within safe board bounds', () => {
    const ids = ['p1', 'p2', 'p3', 'p4'];
    const first = computeInitialMadingLayout(ids);
    const second = computeInitialMadingLayout(ids);

    expect(first).toEqual(second);
    expect(Object.keys(first)).toEqual(ids);

    for (const pos of Object.values(first)) {
      expect(pos.x).toBeGreaterThanOrEqual(1);
      expect(pos.x).toBeLessThanOrEqual(72);
      expect(pos.y).toBeGreaterThanOrEqual(18);
    }
  });

  it('clamps extreme drag coordinates inside board bounds', () => {
    const boardHeight = computeBoardHeight(6);
    expect(clampMadingPosition(-40, -100, boardHeight)).toEqual({ x: 1, y: 18 });
    expect(clampMadingPosition(140, 9999, boardHeight)).toEqual({
      x: 72,
      y: boardHeight - 230,
    });
  });

  it('brings a card to the front z-index cleanly', () => {
    const layout = computeInitialMadingLayout(['p1', 'p2', 'p3']);
    const raised = bringCardToFront(layout, 'p1');
    expect(raised.p1.z).toBe(4);
    expect(raised.p3.z).toBe(3);
  });

  it('persists, reloads, and clears saved mading layouts safely', () => {
    const ids = ['p1', 'p2'];
    const boardHeight = computeBoardHeight(2);
    const custom = {
      p1: { x: 45, y: 120, z: 5, rotate: -1 },
      p2: { x: 12, y: 80, z: 2, rotate: 1.5 },
    };

    saveMadingLayout('galeri-all', custom);
    const loaded = loadSavedMadingLayout('galeri-all', ids, boardHeight);
    expect(loaded?.p1.x).toBe(45);
    expect(loaded?.p1.y).toBe(120);

    clearSavedMadingLayout('galeri-all');
    expect(loadSavedMadingLayout('galeri-all', ids, boardHeight)).toBeNull();
  });
});

describe('GalleryMadingBoard on /galeri', () => {
  const photos = [
    makePhoto(1, 'resmi'),
    makePhoto(2, 'acara'),
    makePhoto(3, 'aib'),
  ];

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('filters photos by category tab directly on the mading board', () => {
    const { container } = render(<GalleryMadingBoard photos={photos} />);

    expect(container.querySelectorAll('[data-mading-card]')).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Arsip Aib' }));
    expect(container.querySelectorAll('[data-mading-card]')).toHaveLength(1);
    expect(container.querySelector('[data-mading-card="photo-3"]')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Semua' }));
    expect(container.querySelectorAll('[data-mading-card]')).toHaveLength(3);
  });

  it('drags a photo card, enables reset, and restores original layout on Rapikan posisi', () => {
    const { container } = render(<GalleryMadingBoard photos={photos} />);

    const card = container.querySelector('[data-mading-card="photo-1"]') as HTMLElement;
    expect(card).toBeTruthy();
    const initialLeft = card.style.left;
    const initialTop = card.style.top;

    const resetButton = screen.getByRole('button', { name: /Rapikan posisi/i });
    expect(resetButton).toBeDisabled();

    fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 190, clientY: 160 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 190, clientY: 160 });

    expect(card.style.left).not.toBe(initialLeft);
    expect(card.style.top).not.toBe(initialTop);
    expect(resetButton).not.toBeDisabled();

    // Immediately clicking after a drag should NOT accidentally open the Lightbox
    const firstPhotoBtn = card.querySelector(
      'button[aria-label="Perbesar foto: Momen kelas 1"]'
    ) as HTMLButtonElement;
    fireEvent.click(firstPhotoBtn);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(resetButton);
    expect(card.style.left).toBe(initialLeft);
    expect(card.style.top).toBe(initialTop);
    expect(resetButton).toBeDisabled();
  });

  it('opens Lightbox on clean mouse pointerDown/Up/click without pointer capture hijacking', () => {
    const { container } = render(<GalleryMadingBoard photos={photos} />);

    const card = container.querySelector('[data-mading-card="photo-1"]') as HTMLElement;
    const captureSpy = vi.fn();
    card.setPointerCapture = captureSpy;

    const firstPhotoBtn = card.querySelector(
      'button[aria-label="Perbesar foto: Momen kelas 1"]'
    ) as HTMLButtonElement;

    fireEvent.pointerDown(firstPhotoBtn, { button: 0, pointerId: 2, clientX: 120, clientY: 120 });
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 121, clientY: 120 });
    fireEvent.click(firstPhotoBtn);

    expect(captureSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mode Grid/i }));
    expect(container.querySelector('[data-mading-board="desktop"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Mode Mading/i }));
    expect(container.querySelector('[data-mading-board="desktop"]')).not.toBeNull();
  });
});
