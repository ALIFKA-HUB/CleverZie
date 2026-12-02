import { beforeEach, describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Photo } from '@/types/database';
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

const makePhoto = (index: number): Photo => ({
  id: `photo-${index}`,
  album_id: 'album-1',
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

    saveMadingLayout('album-test', custom);
    const loaded = loadSavedMadingLayout('album-test', ids, boardHeight);
    expect(loaded?.p1.x).toBe(45);
    expect(loaded?.p1.y).toBe(120);

    clearSavedMadingLayout('album-test');
    expect(loadSavedMadingLayout('album-test', ids, boardHeight)).toBeNull();
  });
});

describe('GalleryMadingBoard component', () => {
  const photos = [makePhoto(1), makePhoto(2), makePhoto(3)];

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('drags a photo card, enables reset, and restores original layout on Rapikan posisi', () => {
    const { container } = render(
      <GalleryMadingBoard
        albumSlug="kelas-xii"
        photos={photos}
        category="acara"
        albumTitle="Acara Kelas"
      />
    );

    const card = container.querySelector('[data-mading-card="photo-1"]') as HTMLElement;
    expect(card).toBeTruthy();
    const initialLeft = card.style.left;
    const initialTop = card.style.top;

    const resetButton = screen.getByRole('button', { name: /Rapikan posisi/i });
    expect(resetButton).toBeDisabled();

    fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 190, clientY: 160 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 190, clientY: 160 });

    expect(card.style.left).not.toBe(initialLeft);
    expect(card.style.top).not.toBe(initialTop);
    expect(resetButton).not.toBeDisabled();

    fireEvent.click(resetButton);
    expect(card.style.left).toBe(initialLeft);
    expect(card.style.top).toBe(initialTop);
    expect(resetButton).toBeDisabled();
  });

  it('opens Lightbox on clean photo click and switches between Mading and Grid modes', () => {
    const { container } = render(
      <GalleryMadingBoard
        albumSlug="kelas-xii"
        photos={photos}
        category="resmi"
        albumTitle="Foto Resmi"
      />
    );

    const desktopBoard = container.querySelector('[data-mading-board="desktop"]') as HTMLElement;
    const firstPhotoBtn = desktopBoard.querySelector(
      'button[aria-label="Perbesar foto: Momen kelas 1"]'
    ) as HTMLButtonElement;
    fireEvent.click(firstPhotoBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mode Grid/i }));
    expect(container.querySelector('[data-mading-board="desktop"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Mode Mading/i }));
    expect(container.querySelector('[data-mading-board="desktop"]')).not.toBeNull();
  });
});
