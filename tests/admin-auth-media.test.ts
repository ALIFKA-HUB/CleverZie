import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  validateImageFile,
  buildStoragePath,
  slugifyAlbumTitle,
} from '@/lib/media/media-helpers';
import {
  assertAuthenticatedUser,
  requireAdminUser,
} from '@/lib/security/require-admin';
import { removeStorageObjects, CLASS_MEDIA_BUCKET } from '@/lib/media/storage';
import {
  createStudent,
  updateStudent,
  deleteStudent,
} from '@/actions/students';
import { updateSiteSettings } from '@/actions/settings';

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

describe('admin guard & media path helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured.mockReturnValue(true);
    mockStorageRemove.mockResolvedValue({ data: [], error: null });
  });

  it('throws Unauthorized when user object is null', () => {
    expect(() => assertAuthenticatedUser(null)).toThrow('Unauthorized');
    expect(
      assertAuthenticatedUser({ id: 'adm-1', email: 'admin@cleverzie.id' }).id
    ).toBe('adm-1');
  });

  it('requireAdminUser resolves authenticated user and rejects unauthenticated requests', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'adm-2', email: 'pengurus@cleverzie.id' } },
      error: null,
    });
    const admin = await requireAdminUser();
    expect(admin).toEqual({ id: 'adm-2', email: 'pengurus@cleverzie.id' });

    mockGetUser.mockResolvedValueOnce({
      data: { user: null },
      error: null,
    });
    await expect(requireAdminUser()).rejects.toThrow('Unauthorized');

    mockIsConfigured.mockReturnValueOnce(false);
    await expect(requireAdminUser()).rejects.toThrow('Unauthorized');
  });

  it('validates allowed image MIME types under 20MB', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 4_000_000 }).valid).toBe(true);
    expect(validateImageFile({ type: 'image/webp', size: 250_000 }).valid).toBe(true);
    expect(validateImageFile({ type: 'application/pdf', size: 100_000 }).valid).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: 21_000_000 }).valid).toBe(false);
  });

  it('builds deterministic .webp storage paths and clean URL slugs', () => {
    expect(buildStoragePath('students', 'stu-1', 'formal-1700')).toBe(
      'students/stu-1/formal-1700.webp'
    );
    expect(slugifyAlbumTitle('Classmeet & 17 Agustusan 2026!')).toBe(
      'classmeet-17-agustusan-2026'
    );
  });

  it('removes unique non-empty storage paths from class-media bucket', async () => {
    const removeMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const fakeSupabase = {
      storage: {
        from: vi.fn(() => ({ remove: removeMock })),
      },
    } as unknown as Parameters<typeof removeStorageObjects>[0];

    await removeStorageObjects(fakeSupabase, [
      null,
      '',
      'students/stu-1/formal.webp',
      'students/stu-1/formal.webp',
      'students/stu-1/candid.webp',
    ]);

    expect(fakeSupabase.storage.from).toHaveBeenCalledWith(CLASS_MEDIA_BUCKET);
    expect(removeMock).toHaveBeenCalledWith([
      'students/stu-1/formal.webp',
      'students/stu-1/candid.webp',
    ]);
  });

  it('skips storage remove call when no valid paths are provided', async () => {
    const fromMock = vi.fn();
    const fakeSupabase = {
      storage: { from: fromMock },
    } as unknown as Parameters<typeof removeStorageObjects>[0];

    await removeStorageObjects(fakeSupabase, [null, undefined, '   ']);
    expect(fromMock).not.toHaveBeenCalled();
  });
});

describe('admin server actions defense-in-depth & storage cleanup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured.mockReturnValue(true);
    mockStorageRemove.mockResolvedValue({ data: [], error: null });
  });

  it('rejects unauthenticated student and settings mutations before hitting DB', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const createRes = await createStudent({
      absent_number: 1,
      full_name: 'Alifka',
      nickname: 'Alif',
      birth_date: null,
      role_title: null,
      quote: null,
      social_links_json: {},
    });
    expect(createRes).toEqual({ ok: false, error: 'Unauthorized' });

    const settingsRes = await updateSiteSettings({
      class_name: 'XII PPLG - RPL 1',
      edition_label: 'Cleverzie 2026/2027',
      tagline: 'Arsip kelas',
      homeroom_teacher: 'Pak Budi',
      instagram_url: null,
      core_committee_json: [],
      is_confess_open: true,
    });
    expect(settingsRes).toEqual({ ok: false, error: 'Unauthorized' });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('updateStudent deletes replaced formal photo from class-media and revalidates / and /siswa', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const studentId = '11111111-1111-4111-8111-111111111111';
    const existingRow = {
      id: studentId,
      formal_photo_path: 'students/stu-1/formal-old.webp',
      candid_photo_path: 'students/stu-1/candid-keep.webp',
    };
    const updatedRow = {
      id: studentId,
      absent_number: 1,
      full_name: 'Alifka',
      nickname: 'Alif',
      formal_photo_path: 'students/stu-1/formal-new.webp',
      candid_photo_path: 'students/stu-1/candid-keep.webp',
    };

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: existingRow, error: null }),
        }),
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            single: async () => ({ data: updatedRow, error: null }),
          }),
        }),
      }),
    }));

    const res = await updateStudent(studentId, {
      absent_number: 1,
      full_name: 'Alifka',
      nickname: 'Alif',
      birth_date: null,
      role_title: null,
      quote: null,
      social_links_json: {},
      formal_photo_url: 'https://example.supabase.co/formal-new.webp',
      formal_photo_path: 'students/stu-1/formal-new.webp',
      candid_photo_url: 'https://example.supabase.co/candid-keep.webp',
      candid_photo_path: 'students/stu-1/candid-keep.webp',
    });

    expect(res.ok).toBe(true);
    expect(mockStorageFrom).toHaveBeenCalledWith(CLASS_MEDIA_BUCKET);
    expect(mockStorageRemove).toHaveBeenCalledWith([
      'students/stu-1/formal-old.webp',
    ]);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/siswa');
  });

  it('deleteStudent removes both old photo paths and revalidates / and /siswa', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'adm-1', email: 'admin@cleverzie.id' } },
      error: null,
    });

    const studentId = '22222222-2222-4222-8222-222222222222';
    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: {
              id: studentId,
              formal_photo_path: 'students/stu-2/formal.webp',
              candid_photo_path: 'students/stu-2/candid.webp',
            },
            error: null,
          }),
        }),
      }),
      delete: () => ({
        eq: async () => ({ error: null }),
      }),
    }));

    const res = await deleteStudent(studentId);
    expect(res.ok).toBe(true);
    expect(mockStorageRemove).toHaveBeenCalledWith([
      'students/stu-2/formal.webp',
      'students/stu-2/candid.webp',
    ]);
    expect(mockRevalidatePath).toHaveBeenCalledWith('/');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/siswa');
  });
});
