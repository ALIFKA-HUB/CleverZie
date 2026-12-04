import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanupUnreferencedStoragePaths } from '@/lib/media/server-cleanup';
import { CLASS_MEDIA_BUCKET } from '@/lib/media/storage';
import { updateStudent, deleteStudent } from '@/actions/students';
import { createAlbum, deleteAlbum } from '@/actions/albums';
import { updateSiteSettings } from '@/actions/settings';
import { deleteReply, toggleConfessOpen } from '@/actions/confess-admin';
import { signOutAdmin } from '@/actions/auth';

const mockGetUser = vi.fn();
const mockSignOut = vi.fn();
const mockFrom = vi.fn();
const mockStorageRemove = vi.fn();
const mockStorageFrom = vi.fn(() => ({ remove: mockStorageRemove }));
const mockIsConfigured = vi.fn(() => true);
const mockRevalidatePath = vi.fn();
const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock('@/lib/supabase/config', () => ({
  isSupabaseConfigured: () => mockIsConfigured(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      signOut: mockSignOut,
    },
    from: mockFrom,
    storage: {
      from: mockStorageFrom,
    },
  })),
}));

function buildCountSupabase(
  countsByTableColumn: Record<string, { count: number | null; error: unknown }>,
  options: { removeThrows?: Error; queryThrowsOn?: string } = {}
) {
  const removeMock = options.removeThrows
    ? vi.fn().mockRejectedValue(options.removeThrows)
    : vi.fn().mockResolvedValue({ data: [], error: null });
  const storageFromMock = vi.fn(() => ({ remove: removeMock }));

  const fromMock = vi.fn((table: string) => ({
    select: (_cols: string, _opts?: { count?: string; head?: boolean }) => ({
      eq: async (column: string, value: string) => {
        const key = `${table}.${column}=${value}`;
        if (options.queryThrowsOn && key === options.queryThrowsOn) {
          throw new Error('Network failure during ref check');
        }
        return countsByTableColumn[key] ?? { count: 0, error: null };
      },
    }),
  }));

  const client = {
    from: fromMock,
    storage: { from: storageFromMock },
  } as unknown as Parameters<typeof cleanupUnreferencedStoragePaths>[0];

  return { client, removeMock, storageFromMock, fromMock };
}

describe('cleanupUnreferencedStoragePaths', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preserves a path when at least 1 student row still references it', async () => {
    const { client, removeMock } = buildCountSupabase({
      'students.formal_photo_path=students/temp-formal.jpg': {
        count: 1,
        error: null,
      },
    });

    const removed = await cleanupUnreferencedStoragePaths(client, [
      'students/temp-formal.jpg',
    ]);

    expect(removed).toEqual([]);
    expect(removeMock).not.toHaveBeenCalled();
  });

  it('deletes a path when 0 rows across students, albums, photos, and site_settings reference it', async () => {
    const { client, removeMock, storageFromMock } = buildCountSupabase({});

    const removed = await cleanupUnreferencedStoragePaths(client, [
      'students/old-unique.webp',
      'students/old-unique.webp',
    ]);

    expect(removed).toEqual(['students/old-unique.webp']);
    expect(storageFromMock).toHaveBeenCalledWith(CLASS_MEDIA_BUCKET);
    expect(removeMock).toHaveBeenCalledWith(['students/old-unique.webp']);
  });

  it('swallows errors from removeStorageObjects and reference-count queries without throwing', async () => {
    const { client: clientDbErr, removeMock: removeDbErr } = buildCountSupabase({
      'albums.cover_photo_path=students/db-err.webp': {
        count: 0,
        error: { message: 'timeout' },
      },
    });
    await expect(
      cleanupUnreferencedStoragePaths(clientDbErr, ['students/db-err.webp'])
    ).resolves.toEqual([]);
    expect(removeDbErr).not.toHaveBeenCalled();

    const { client: clientQueryErr } = buildCountSupabase(
      {},
      { queryThrowsOn: 'photos.storage_path=students/err-query.webp' }
    );
    await expect(
      cleanupUnreferencedStoragePaths(clientQueryErr, ['students/err-query.webp'])
    ).resolves.toEqual([]);

    const { client: clientRemoveErr } = buildCountSupabase(
      {},
      { removeThrows: new Error('Storage delete failed') }
    );
    await expect(
      cleanupUnreferencedStoragePaths(clientRemoveErr, ['students/err-remove.webp'])
    ).resolves.toEqual([]);
  });

  it('rejects traversal, absolute, empty, and overly long paths', async () => {
    const { client, removeMock, fromMock } = buildCountSupabase({});
    const tooLong = `students/${'a'.repeat(500)}.webp`;

    const removed = await cleanupUnreferencedStoragePaths(client, [
      '../secret',
      'students/../secret.webp',
      '/abs',
      '',
      '   ',
      null,
      undefined,
      tooLong,
    ]);

    expect(removed).toEqual([]);
    expect(fromMock).not.toHaveBeenCalled();
    expect(removeMock).not.toHaveBeenCalled();
  });
});

describe('admin server action hardening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured.mockReturnValue(true);
    mockStorageRemove.mockResolvedValue({ data: [], error: null });
    mockSignOut.mockResolvedValue({ error: null });
  });

  it('updateStudent and deleteStudent accept seeded non-RFC-9562 PostgreSQL UUIDs', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const seededId = '00000000-0000-0000-0000-000000000001';

    mockFrom.mockImplementation(() => ({
      select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
        if (opts?.head) {
          return {
            eq: async () => ({ count: 0, error: null }),
          };
        }
        return {
          eq: () => ({
            single: async () => ({
              data: {
                id: seededId,
                formal_photo_path: null,
                candid_photo_path: null,
              },
              error: null,
            }),
          }),
        };
      },
      update: () => ({
        eq: () => ({
          select: () => ({
            single: async () => ({
              data: {
                id: seededId,
                absent_number: 1,
                full_name: 'Alifka',
                nickname: 'Alif',
              },
              error: null,
            }),
          }),
        }),
      }),
      delete: () => ({
        eq: async () => ({ error: null }),
      }),
    }));

    const updateRes = await updateStudent(seededId, {
      absent_number: 1,
      full_name: 'Alifka',
      nickname: 'Alif',
      birth_date: null,
      role_title: null,
      quote: null,
      social_links_json: {},
    });
    expect(updateRes.ok).toBe(true);

    const deleteRes = await deleteStudent(seededId);
    expect(deleteRes.ok).toBe(true);
  });

  it('toggleConfessOpen falls back to upsert when update affects 0 rows and revalidates layout + confess detail', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          update: () => ({
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
            }),
          }),
          upsert: upsertMock,
        };
      }
      return {};
    });

    const res = await toggleConfessOpen(true);

    expect(res).toEqual({ ok: true });
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        is_confess_open: true,
        updated_at: expect.any(String),
      }),
      { onConflict: 'id' }
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/confess/[id]', 'page');
  });

  it('signOutAdmin still calls supabase.auth.signOut when requireAdminUser fails, revalidates /admin layout, and redirects', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'JWT expired' },
    });
    mockSignOut.mockRejectedValueOnce(new Error('Cookie clear warning'));

    await expect(signOutAdmin()).rejects.toThrow('NEXT_REDIRECT:/admin/login');

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin', 'layout');
    expect(mockRedirect).toHaveBeenCalledWith('/admin/login');
  });

  it('createAlbum retries once with a suffixed slug on Postgres duplicate slug 23505', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const insertedSlugs: string[] = [];
    mockFrom.mockImplementation(() => ({
      insert: (row: { slug: string }) => {
        insertedSlugs.push(row.slug);
        return {
          select: () => ({
            single: async () => {
              if (insertedSlugs.length === 1) {
                return {
                  data: null,
                  error: { code: '23505', message: 'duplicate key value' },
                };
              }
              return {
                data: { id: '00000000-0000-0000-0000-000000000009', ...row },
                error: null,
              };
            },
          }),
        };
      },
    }));

    const res = await createAlbum({
      title: 'Classmeet 2026',
      category: 'acara',
      event_date: '2026-08-17',
      description: null,
    });

    expect(res.ok).toBe(true);
    expect(insertedSlugs).toHaveLength(2);
    expect(insertedSlugs[0]).toBe('classmeet-2026');
    expect(insertedSlugs[1]).toMatch(/^classmeet-2026-[a-z0-9]{1,4}$/);
  });

  it('deleteAlbum returns error when reading album photos fails before deleting album', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const albumId = '00000000-0000-0000-0000-000000000010';
    const albumDeleteMock = vi.fn();

    mockFrom.mockImplementation((table: string) => {
      if (table === 'albums') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: albumId, slug: 'test', cover_photo_path: null },
                error: null,
              }),
            }),
          }),
          delete: albumDeleteMock,
        };
      }
      return {
        select: () => ({
          eq: async () => ({
            data: null,
            error: { message: 'DB read failed' },
          }),
        }),
      };
    });

    const res = await deleteAlbum(albumId);
    expect(res).toEqual({
      ok: false,
      error: 'Gagal membaca daftar foto album.',
    });
    expect(albumDeleteMock).not.toHaveBeenCalled();
  });

  it('deleteReply returns error when checking reply fails', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const replyId = '00000000-0000-0000-0000-000000000011';
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: null,
            error: { message: 'Connection error' },
          }),
        }),
      }),
    }));

    const res = await deleteReply(replyId);
    expect(res).toEqual({
      ok: false,
      error: 'Gagal memeriksa data balasan.',
    });
  });

  it('updateSiteSettings preserves shared hero path when still referenced and revalidates layout + admin confess', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              return {
                eq: async () => ({ count: 0, error: null }),
              };
            }
            return {
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 1, hero_image_path: 'settings/hero-old.webp' },
                  error: null,
                }),
              }),
            };
          },
          upsert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: 1,
                  class_name: 'XII PPLG - RPL 1',
                  edition_label: 'Cleverzie 2026/2027',
                  tagline: 'Arsip kelas',
                  homeroom_teacher: 'Pak Budi',
                  instagram_url: null,
                  core_committee_json: [],
                  is_confess_open: true,
                  hero_image_path: 'settings/hero-new.webp',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({ count: 1, error: null }),
        }),
      };
    });

    const res = await updateSiteSettings({
      class_name: 'XII PPLG - RPL 1',
      edition_label: 'Cleverzie 2026/2027',
      tagline: 'Arsip kelas',
      homeroom_teacher: 'Pak Budi',
      instagram_url: null,
      core_committee_json: [],
      is_confess_open: true,
      hero_image_url: 'https://example.supabase.co/hero-new.webp',
      hero_image_path: 'settings/hero-new.webp',
    });

    expect(res.ok).toBe(true);
    expect(mockStorageRemove).not.toHaveBeenCalled();
    expect(mockRevalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/admin/confess');
  });
});
