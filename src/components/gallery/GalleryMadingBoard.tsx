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
  Images,
  PushPin,
} from '@phosphor-icons/react';
import type { GalleryMadingPhoto } from '@/lib/public-data';
import { BalancedMasonry } from '@/components/gallery/BalancedMasonry';
import { LightboxModal } from '@/components/gallery/LightboxModal';
import {
  ALBUM_CATEGORY_LABELS,
  GALLERY_FILTER_TABS,
  shouldShowWashiTape,
  type GalleryFilterKey,
} from '@/components/gallery/gallery-helpers';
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
  photos: GalleryMadingPhoto[];
  initialCategory?: GalleryFilterKey;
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
const MOBILE_TILTS = [
  '-rotate-[1.4deg]',
  'rotate-[1.2deg]',
  '-rotate-[0.8deg]',
  'rotate-[1.5deg]',
] as const;

export function GalleryMadingBoard({
  photos,
  initialCategory = 'all',
}: GalleryMadingBoardProps) {
  const [activeCategory, setActiveCategory] =
    useState<GalleryFilterKey>(initialCategory);
  const [viewMode, setViewMode] = useState<'mading' | 'grid'>('mading');

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return photos;
    return photos.filter((photo) => photo.album_category === activeCategory);
  }, [photos, activeCategory]);

  const storageScope = `galeri-${activeCategory}`;
  const photoIds = useMemo(
    () => filteredPhotos.map((photo) => photo.id),
    [filteredPhotos]
  );
  const boardHeight = useMemo(
    () => computeBoardHeight(filteredPhotos.length),
    [filteredPhotos.length]
  );
  const initialLayout = useMemo(
    () => computeInitialMadingLayout(photoIds),
    [photoIds]
  );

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
  const detachDragListenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    return () => {
      detachDragListenersRef.current?.();
      detachDragListenersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const saved = loadSavedMadingLayout(storageScope, photoIds, boardHeight);
    if (saved) {
      setLayout(saved);
      setHasCustomLayout(true);
    } else {
      setLayout(initialLayout);
      setHasCustomLayout(false);
    }
    setActiveLightboxIndex(null);
  }, [storageScope, photoIds, boardHeight, initialLayout]);

  const rowCount = Math.max(1, Math.ceil(filteredPhotos.length / 3));

  const handleResetLayout = () => {
    clearSavedMadingLayout(storageScope);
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

    detachDragListenersRef.current?.();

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

    const handleWindowMove = (moveEvent: globalThis.PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== moveEvent.pointerId) return;

      const deltaX = moveEvent.clientX - active.startClientX;
      const deltaY = moveEvent.clientY - active.startClientY;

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

    const handleWindowEnd = (endEvent: globalThis.PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== endEvent.pointerId) return;

      detachDragListenersRef.current?.();
      detachDragListenersRef.current = null;

      if (active.hasMoved) {
        saveMadingLayout(storageScope, layoutRef.current);
        setHasCustomLayout(true);
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }

      dragRef.current = null;
      setDraggingId(null);
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowEnd);
    window.addEventListener('pointercancel', handleWindowEnd);
    detachDragListenersRef.current = () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowEnd);
      window.removeEventListener('pointercancel', handleWindowEnd);
    };

    setLayout((prev) => bringCardToFront(prev, photoId));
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
      saveMadingLayout(storageScope, updated);
      return updated;
    });
    setHasCustomLayout(true);
  };

  const activeTabLabel =
    GALLERY_FILTER_TABS.find((tab) => tab.key === activeCategory)?.label ??
    'Galeri Kelas';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-dashed border-hairline">
        <div
          role="group"
          aria-label="Filter kategori foto mading"
          className="flex flex-wrap items-center gap-2"
        >
          {GALLERY_FILTER_TABS.map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                aria-pressed={active}
                className={`btn-quiet-zine !min-h-[40px] !px-3.5 ${
                  active ? '!bg-accent-soft !text-accent !border-accent' : ''
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-ink-muted mr-1">
            <span className="tabular-nums text-ink font-semibold">
              {filteredPhotos.length}
            </span>{' '}
            foto
          </p>

          {viewMode === 'mading' && filteredPhotos.length > 0 && (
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
                viewMode === 'mading'
                  ? '!bg-accent-soft !text-accent !border-accent'
                  : ''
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
                viewMode === 'grid'
                  ? '!bg-accent-soft !text-accent !border-accent'
                  : ''
              }`}
            >
              <GridFour size={15} weight="regular" aria-hidden="true" />
              <span>Mode Grid</span>
            </button>
          </div>
        </div>
      </div>

      {filteredPhotos.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-sm p-8 text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-lg bg-subtle border border-hairline flex items-center justify-center text-ink-muted">
            <Images size={22} weight="regular" aria-hidden="true" />
          </div>
          <p className="font-display font-semibold text-xl text-ink">
            {photos.length === 0
              ? 'Belum ada foto yang diunggah'
              : 'Belum ada foto di kategori ini'}
          </p>
          <p className="text-sm text-ink-muted">
            {photos.length === 0
              ? 'Foto yang diunggah pengurus lewat panel admin akan otomatis tampil di mading ini.'
              : 'Pilih tab kategori lain atau tampilkan semua foto.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <BalancedMasonry
          photos={filteredPhotos}
          category={activeCategory === 'all' ? 'resmi' : activeCategory}
          albumTitle={activeTabLabel}
        />
      ) : (
        <>
          <p className="font-hand text-xl sm:text-2xl text-ink-muted leading-snug">
            Geser foto di papan mading sesukamu, klik foto untuk perbesar.
          </p>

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
                style={{ top: `${rowIdx * 435 + 38}px` }}
                className="mading-string pointer-events-none absolute inset-x-0"
              />
            ))}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 right-5 z-0 sticky-yellow border px-3 py-1.5 rounded-sm rotate-2"
            >
              <span className="washi-tape pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-10 -rotate-3" />
              <span className="font-hand text-base text-ink leading-none">
                Mading XII PPLG &apos;27
              </span>
            </div>

            {filteredPhotos.map((photo, index) => {
              const pos = layout[photo.id] ?? initialLayout[photo.id];
              const isDragging = draggingId === photo.id;
              const hasWashiTape = shouldShowWashiTape(photo.album_category);

              return (
                <figure
                  key={photo.id}
                  data-mading-card={photo.id}
                  onPointerDown={(event) => handlePointerDown(event, photo.id)}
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
                        photo.caption ||
                        `Foto ${index + 1} album ${photo.album_title}`
                      }
                      width={photo.width ?? 1200}
                      height={photo.height ?? 900}
                      sizes="330px"
                      draggable={false}
                      className="w-full h-auto max-h-[240px] object-cover pointer-events-none"
                    />
                  </button>

                  <figcaption className="mt-2.5 px-0.5 space-y-0.5">
                    <p className="font-hand text-xl text-ink leading-snug line-clamp-2">
                      {photo.caption || photo.album_title}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {ALBUM_CATEGORY_LABELS[photo.album_category]}
                    </p>
                  </figcaption>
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
              {filteredPhotos.map((photo, index) => (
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
                        photo.caption ||
                        `Foto ${index + 1} album ${photo.album_title}`
                      }
                      width={photo.width ?? 1200}
                      height={photo.height ?? 900}
                      sizes="46vw"
                      className="w-full h-auto object-cover"
                    />
                  </button>

                  <figcaption className="mt-2 px-0.5 space-y-0.5">
                    <p className="font-hand text-lg text-ink leading-snug line-clamp-2">
                      {photo.caption || photo.album_title}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {ALBUM_CATEGORY_LABELS[photo.album_category]}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <LightboxModal
            photos={filteredPhotos}
            activeIndex={activeLightboxIndex}
            albumTitle={activeTabLabel}
            onClose={() => setActiveLightboxIndex(null)}
            onChangeIndex={setActiveLightboxIndex}
          />
        </>
      )}
    </div>
  );
}
