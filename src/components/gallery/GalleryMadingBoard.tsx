'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import Image from 'next/image';
import {
  ArrowCounterClockwise,
  GridFour,
  PushPin,
} from '@phosphor-icons/react';
import type { AlbumCategory, Photo } from '@/types/database';
import { BalancedMasonry } from '@/components/gallery/BalancedMasonry';
import { LightboxModal } from '@/components/gallery/LightboxModal';
import { shouldShowWashiTape } from '@/components/gallery/gallery-helpers';
import {
  bringCardToFront,
  clampMadingPosition,
  clearSavedMadingLayout,
  computeBoardHeight,
  computeInitialMadingLayout,
  loadSavedMadingLayout,
  saveMadingLayout,
  type MadingLayoutMap,
} from '@/components/gallery/mading-helpers';

interface GalleryMadingBoardProps {
  albumSlug: string;
  photos: Photo[];
  category: AlbumCategory;
  albumTitle: string;
}

interface ActiveDragState {
  photoId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  boardWidth: number;
  hasMoved: boolean;
}

const DRAG_THRESHOLD_PX = 6;
const MOBILE_TILTS = ['-rotate-[1.4deg]', 'rotate-[1.2deg]', '-rotate-[0.8deg]', 'rotate-[1.5deg]'] as const;

export function GalleryMadingBoard({
  albumSlug,
  photos,
  category,
  albumTitle,
}: GalleryMadingBoardProps) {
  const photoIds = useMemo(() => photos.map((photo) => photo.id), [photos]);
  const boardHeight = useMemo(
    () => computeBoardHeight(photos.length),
    [photos.length]
  );
  const initialLayout = useMemo(
    () => computeInitialMadingLayout(photoIds),
    [photoIds]
  );

  const [viewMode, setViewMode] = useState<'mading' | 'grid'>('mading');
  const [layout, setLayout] = useState<MadingLayoutMap>(initialLayout);
  const [hasCustomLayout, setHasCustomLayout] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(
    null
  );

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<ActiveDragState | null>(null);
  const layoutRef = useRef<MadingLayoutMap>(layout);
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    const saved = loadSavedMadingLayout(albumSlug, photoIds, boardHeight);
    if (saved) {
      setLayout(saved);
      setHasCustomLayout(true);
    } else {
      setLayout(initialLayout);
      setHasCustomLayout(false);
    }
  }, [albumSlug, photoIds, boardHeight, initialLayout]);

  if (photos.length === 0) {
    return (
      <BalancedMasonry
        photos={photos}
        category={category}
        albumTitle={albumTitle}
      />
    );
  }

  const hasWashiTape = shouldShowWashiTape(category);
  const rowCount = Math.max(1, Math.ceil(photos.length / 3));

  const handleResetLayout = () => {
    clearSavedMadingLayout(albumSlug);
    setLayout(initialLayout);
    setHasCustomLayout(false);
    setDraggingId(null);
  };

  const handlePointerDown = (
    event: PointerEvent<HTMLElement>,
    photoId: string
  ) => {
    if (event.button !== 0) return;
    const board = boardRef.current;
    const cardPos = layoutRef.current[photoId] ?? initialLayout[photoId];
    if (!board || !cardPos) return;

    const rect = board.getBoundingClientRect();
    const boardWidth = Math.max(rect.width, 320);

    suppressNextClickRef.current = false;
    dragRef.current = {
      photoId,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: cardPos.x,
      originY: cardPos.y,
      boardWidth,
      hasMoved: false,
    };

    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    setLayout((prev) => bringCardToFront(prev, photoId));
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - active.startClientX;
    const deltaY = event.clientY - active.startClientY;

    if (!active.hasMoved) {
      if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;
      active.hasMoved = true;
      suppressNextClickRef.current = true;
      setDraggingId(active.photoId);
    }

    const nextX = active.originX + (deltaX / active.boardWidth) * 100;
    const nextY = active.originY + deltaY;
    const clamped = clampMadingPosition(nextX, nextY, boardHeight);

    setLayout((prev) => {
      const current = prev[active.photoId];
      if (!current) return prev;
      return {
        ...prev,
        [active.photoId]: {
          ...current,
          x: clamped.x,
          y: clamped.y,
        },
      };
    });
  };

  const finishDrag = (event: PointerEvent<HTMLElement>) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    if (
      typeof event.currentTarget.hasPointerCapture === 'function' &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (active.hasMoved) {
      saveMadingLayout(albumSlug, layoutRef.current);
      setHasCustomLayout(true);
    }

    dragRef.current = null;
    setDraggingId(null);
  };

  const handlePhotoClick = (index: number) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    setActiveLightboxIndex(index);
  };

  const handlePinKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    photoId: string
  ) => {
    const stepMap: Record<string, [number, number]> = {
      ArrowLeft: [-2.5, 0],
      ArrowRight: [2.5, 0],
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
    };
    const delta = stepMap[event.key];
    if (!delta) return;

    event.preventDefault();
    setLayout((prev) => {
      const raised = bringCardToFront(prev, photoId);
      const current = raised[photoId];
      if (!current) return prev;
      const clamped = clampMadingPosition(
        current.x + delta[0],
        current.y + delta[1],
        boardHeight
      );
      const updated: MadingLayoutMap = {
        ...raised,
        [photoId]: {
          ...current,
          x: clamped.x,
          y: clamped.y,
        },
      };
      saveMadingLayout(albumSlug, updated);
      return updated;
    });
    setHasCustomLayout(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-hand text-xl sm:text-2xl text-ink-muted leading-snug">
          {viewMode === 'mading'
            ? 'Geser foto di papan mading sesukamu, klik foto untuk perbesar.'
            : 'Tampilan grid rapi untuk melihat semua foto secara berurutan.'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === 'mading' && (
            <button
              type="button"
              onClick={handleResetLayout}
              disabled={!hasCustomLayout}
              className="btn-quiet-zine !min-h-[40px] !px-3.5"
            >
              <ArrowCounterClockwise
                size={15}
                weight="regular"
                aria-hidden="true"
              />
              <span>Rapikan posisi</span>
            </button>
          )}

          <div
            role="group"
            aria-label="Mode tampilan galeri"
            className="inline-flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setViewMode('mading')}
              aria-pressed={viewMode === 'mading'}
              className={`btn-quiet-zine !min-h-[40px] !px-3.5 ${
                viewMode === 'mading' ? '!bg-accent-soft !text-accent !border-accent' : ''
              }`}
            >
              <PushPin size={15} weight="regular" aria-hidden="true" />
              <span>Mode Mading</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`btn-quiet-zine !min-h-[40px] !px-3.5 ${
                viewMode === 'grid' ? '!bg-accent-soft !text-accent !border-accent' : ''
              }`}
            >
              <GridFour size={15} weight="regular" aria-hidden="true" />
              <span>Mode Grid</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <BalancedMasonry
          photos={photos}
          category={category}
          albumTitle={albumTitle}
        />
      ) : (
        <>
          <div
            ref={boardRef}
            data-mading-board="desktop"
            style={{ minHeight: `${boardHeight}px` }}
            className="hidden md:block relative w-full rounded-sm mading-board overflow-hidden select-none"
          >
            {Array.from({ length: rowCount }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                aria-hidden="true"
                style={{ top: `${rowIdx * 330 + 38}px` }}
                className="mading-string pointer-events-none absolute inset-x-0"
              />
            ))}

            {photos.map((photo, index) => {
              const pos = layout[photo.id] ?? initialLayout[photo.id];
              const isDragging = draggingId === photo.id;

              return (
                <figure
                  key={photo.id}
                  data-mading-card={photo.id}
                  onPointerDown={(event) => handlePointerDown(event, photo.id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishDrag}
                  onPointerCancel={finishDrag}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}px`,
                    zIndex: isDragging ? pos.z + 50 : pos.z,
                    transform: isDragging
                      ? 'rotate(0deg) scale(1.02)'
                      : `rotate(${pos.rotate}deg)`,
                  }}
                  className={`absolute w-[26.5%] max-w-[330px] polaroid-print p-2.5 pb-4 rounded-sm touch-none transition-shadow duration-150 motion-reduce:transform-none ${
                    isDragging
                      ? 'cursor-grabbing mading-card-lifted'
                      : 'cursor-grab'
                  }`}
                >
                  <button
                    type="button"
                    onKeyDown={(event) => handlePinKeyDown(event, photo.id)}
                    aria-label={`Geser posisi foto ${index + 1} dengan tombol panah`}
                    title="Tahan untuk geser atau pakai tombol panah"
                    className="mading-clothespin absolute -top-5 left-1/2 -translate-x-1/2 z-20 cursor-grab active:cursor-grabbing"
                  />

                  {hasWashiTape && (
                    <span
                      aria-hidden="true"
                      className="washi-tape pointer-events-none absolute -top-2 right-3 h-4 w-12 rotate-6 z-10"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => handlePhotoClick(index)}
                    aria-label={
                      photo.caption
                        ? `Perbesar foto: ${photo.caption}`
                        : `Perbesar foto ${index + 1}`
                    }
                    className="block w-full overflow-hidden rounded-[2px] bg-subtle cursor-pointer"
                  >
                    <Image
                      src={photo.image_url}
                      alt={
                        photo.caption || `Foto ${index + 1} album ${albumTitle}`
                      }
                      width={photo.width ?? 1200}
                      height={photo.height ?? 900}
                      sizes="330px"
                      draggable={false}
                      className="w-full h-auto max-h-[250px] object-cover pointer-events-none"
                    />
                  </button>

                  {photo.caption && (
                    <figcaption className="mt-2.5 px-0.5 font-hand text-xl text-ink leading-snug line-clamp-2">
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>

          <div
            data-mading-board="mobile"
            className="md:hidden relative rounded-sm mading-board p-4 pt-7 overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="mading-string pointer-events-none absolute top-6 inset-x-0"
            />
            <div className="grid grid-cols-2 gap-4 items-start">
              {photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className={`relative mt-2 polaroid-print p-2 pb-3.5 rounded-sm motion-reduce:transform-none ${
                    MOBILE_TILTS[index % MOBILE_TILTS.length]
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="mading-clothespin pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-20"
                  />

                  <button
                    type="button"
                    onClick={() => setActiveLightboxIndex(index)}
                    aria-label={
                      photo.caption
                        ? `Perbesar foto: ${photo.caption}`
                        : `Perbesar foto ${index + 1}`
                    }
                    className="block w-full overflow-hidden rounded-[2px] bg-subtle"
                  >
                    <Image
                      src={photo.image_url}
                      alt={
                        photo.caption || `Foto ${index + 1} album ${albumTitle}`
                      }
                      width={photo.width ?? 1200}
                      height={photo.height ?? 900}
                      sizes="46vw"
                      className="w-full h-auto object-cover"
                    />
                  </button>

                  {photo.caption && (
                    <figcaption className="mt-2 px-0.5 font-hand text-lg text-ink leading-snug line-clamp-2">
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>

          <LightboxModal
            photos={photos}
            activeIndex={activeLightboxIndex}
            albumTitle={albumTitle}
            onClose={() => setActiveLightboxIndex(null)}
            onChangeIndex={setActiveLightboxIndex}
          />
        </>
      )}
    </div>
  );
}
