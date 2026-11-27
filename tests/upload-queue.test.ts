import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  runConcurrentQueue,
  getRetryableItems,
  type QueueItemBase,
} from '@/lib/media/upload-queue';
import { deleteAlbum, deletePhotoRecord } from '@/actions/albums';
import {
  deleteConfess,
  deleteReply,
  toggleConfessOpen,
} from '@/actions/confess-admin';
import { CLASS_MEDIA_BUCKET } from '@/lib/media/storage';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockStorageRemove = vi.fn();
const mockStorageFrom = vi.fn(() => ({ remove: mockStorageRemove }));
const mockIsConfigured = vi.fn(() => true);
const mockRevalidatePath = vi.fn();

vi.mock('next/cache', () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}));

vi.mock('@/lib/supabase/config', () => ({
  isSupabaseConfigured: () => mockIsConfigured(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
    storage: {
      from: mockStorageFrom,
    },
  })),
}));

describe('concurrency-limited multi-upload queue', () => {
  it('never exceeds concurrency limit of 3 and preserves successful items on partial failure', async () => {
    let active = 0;
    let peakActive = 0;
    const files = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'];

    const results = await runConcurrentQueue(files, 3, async (file) => {
      active += 1;
      peakActive = Math.max(peakActive, active);
      await new Promise((r) => setTimeout(r, 15));
      active -= 1;
      if (file === 'f4') throw new Error('Network timeout');
      return `${file}.webp`;
    });

    expect(peakActive).toBeLessThanOrEqual(3);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5);
    expect(results[3].status).toBe('rejected');
  });

  it('handles empty queue without invoking worker', async () => {
    const worker = vi.fn();
    const results = await runConcurrentQueue([], 3, worker);
    expect(results).toEqual([]);
    expect(worker).not.toHaveBeenCalled();
  });

  it('selects only error items for retry without re-uploading done items', () => {
    const items: QueueItemBase[] = [
      { id: '1', status: 'done' },
      { id: '2', status: 'error' },
      { id: '3', status: 'done' },
      { id: '4', status: 'error' },
      { id: '5', status: 'queued' },
    ];

    const retryables = getRetryableItems(items);
    expect(retryables.map((item) => item.id)).toEqual(['2', '4']);
  });
});

describe('album & confess admin server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured.mockReturnValue(true);
    mockStorageRemove.mockResolvedValue({ data: [], error: null });
  });

  it('rejects unauthenticated album and confess moderation actions', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const photoRes = await deletePhotoRecord(
      '11111111-1111-4111-8111-111111111111'
    );
    expect(photoRes).toEqual({ ok: false, error: 'Unauthorized' });

    const toggleRes = await toggleConfessOpen(false);
    expect(toggleRes).toEqual({ ok: false, error: 'Unauthorized' });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('deletePhotoRecord removes storage object from class-media and revalidates /galeri and /', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const photoId = '11111111-1111-4111-8111-111111111111';
    const albumId = '22222222-2222-4222-8222-222222222222';

    mockFrom.mockImplementation((table: string) => {
      if (table === 'photos') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: photoId,
                  album_id: albumId,
                  storage_path: 'albums/alb-1/p1.webp',
                },
                error: null,
              }),
            }),
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { slug: 'classmeet-2026' },
              error: null,
            }),
          }),
        }),
      };
    });

    const res = await deletePhotoRecord(photoId);
    expect(res.ok).toBe(true);
    expect(mockStorageFrom).toHaveBeenCalledWith(CLASS_MEDIA_BUCKET);
    expect(mockStorageRemove).toHaveBeenCalledWith(['albums/alb-1/p1.webp']);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/galeri');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/galeri/classmeet-2026');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
  });

  it('deleteAlbum removes cover and all album photos from class-media and revalidates /galeri and /', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const albumId = '33333333-3333-4333-8333-333333333333';

    mockFrom.mockImplementation((table: string) => {
      if (table === 'albums') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: albumId,
                  slug: 'arsip-aib',
                  cover_photo_path: 'albums/alb-3/cover.webp',
                },
                error: null,
              }),
            }),
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({
            data: [
              { storage_path: 'albums/alb-3/p1.webp' },
              { storage_path: 'albums/alb-3/p2.webp' },
            ],
            error: null,
          }),
        }),
      };
    });

    const res = await deleteAlbum(albumId);
    expect(res.ok).toBe(true);
    expect(mockStorageRemove).toHaveBeenCalledWith([
      'albums/alb-3/cover.webp',
      'albums/alb-3/p1.webp',
      'albums/alb-3/p2.webp',
    ]);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/galeri');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
  });

  it('confess moderation actions revalidate /confess and /', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const confessId = '44444444-4444-4444-8444-444444444444';
    const replyId = '55555555-5555-4555-8555-555555555555';

    mockFrom.mockImplementation((table: string) => {
      if (table === 'confesses') {
        return {
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      if (table === 'replies') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: replyId, confess_id: confessId },
                error: null,
              }),
            }),
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      return {
        update: () => ({
          eq: async () => ({ error: null }),
        }),
      };
    });

    expect((await toggleConfessOpen(false)).ok).toBe(true);
    expect((await deleteReply(replyId)).ok).toBe(true);
    expect((await deleteConfess(confessId)).ok).toBe(true);

    expect(mockRevalidatePath).toHaveBeenCalledWith('/confess');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
  });
});
