import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { StudentManager } from '@/components/admin/StudentManager';
import { StudentFormModal } from '@/components/admin/StudentFormModal';
import {
  AlbumManager,
  type AlbumWithPhotos,
} from '@/components/admin/AlbumManager';
import { MultiUploadQueue } from '@/components/admin/MultiUploadQueue';
import type { Student } from '@/types/database';

const mockRefresh = vi.fn();
const mockPush = vi.fn();
let mockPathname = '/admin/siswa';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    push: mockPush,
  }),
  usePathname: () => mockPathname,
}));

vi.mock('next/image', () => ({
  default: (
    props: React.ImgHTMLAttributes<HTMLImageElement> & {
      fill?: boolean;
      unoptimized?: boolean;
    }
  ) => {
    const imgProps = { ...props };
    delete imgProps.fill;
    delete imgProps.unoptimized;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...imgProps} alt={props.alt ?? ''} />;
  },
}));

const mockCreateStudent = vi.fn();
const mockUpdateStudent = vi.fn();
const mockDeleteStudent = vi.fn();

vi.mock('@/actions/students', () => ({
  createStudent: (...args: unknown[]) => mockCreateStudent(...args),
  updateStudent: (...args: unknown[]) => mockUpdateStudent(...args),
  deleteStudent: (...args: unknown[]) => mockDeleteStudent(...args),
}));

const mockCreateAlbum = vi.fn();
const mockUpdateAlbum = vi.fn();
const mockDeleteAlbum = vi.fn();
const mockDeletePhotoRecord = vi.fn();
const mockAddPhotoRecord = vi.fn();

vi.mock('@/actions/albums', () => ({
  createAlbum: (...args: unknown[]) => mockCreateAlbum(...args),
  updateAlbum: (...args: unknown[]) => mockUpdateAlbum(...args),
  deleteAlbum: (...args: unknown[]) => mockDeleteAlbum(...args),
  deletePhotoRecord: (...args: unknown[]) => mockDeletePhotoRecord(...args),
  addPhotoRecord: (...args: unknown[]) => mockAddPhotoRecord(...args),
}));

vi.mock('@/actions/auth', () => ({
  signOutAdmin: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  createBrowserSupabaseClient: () => ({}),
}));

const mockCompressImageToWebP = vi.fn();
vi.mock('@/lib/media/compress', () => ({
  compressImageToWebP: (...args: unknown[]) => mockCompressImageToWebP(...args),
}));

const mockUploadMediaBlob = vi.fn();
const mockRemoveStorageObjects = vi.fn();
vi.mock('@/lib/media/storage', () => ({
  uploadMediaBlob: (...args: unknown[]) => mockUploadMediaBlob(...args),
  removeStorageObjects: (...args: unknown[]) =>
    mockRemoveStorageObjects(...args),
}));

function makeStudent(overrides: Partial<Student> & { id: string; absent_number: number }): Student {
  return {
    full_name: `Siswa ${overrides.absent_number}`,
    nickname: `Panggil ${overrides.absent_number}`,
    birth_date: null,
    role_title: null,
    quote: null,
    formal_photo_url: null,
    formal_photo_path: null,
    candid_photo_url: null,
    candid_photo_path: null,
    social_links_json: {},
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

const sampleStudents: Student[] = [
  makeStudent({
    id: '11111111-1111-4111-8111-111111111106',
    absent_number: 6,
    full_name: 'Citra Kirana',
    nickname: 'Citra',
    role_title: 'Bendahara',
  }),
  makeStudent({
    id: '11111111-1111-4111-8111-111111111116',
    absent_number: 16,
    full_name: 'Dimas Pratama',
    nickname: 'Dimas',
    role_title: 'Sekretaris',
  }),
  makeStudent({
    id: '11111111-1111-4111-8111-111111111126',
    absent_number: 26,
    full_name: 'Raka Putra',
    nickname: 'Raka',
    role_title: null,
  }),
];

const sampleAlbums: AlbumWithPhotos[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    title: 'Classmeet_Super_Long_Title_Without_Spaces_2026',
    slug: 'classmeet-2026',
    category: 'acara',
    event_date: '2026-08-17',
    description: 'Lomba antar kelas',
    cover_photo_url: null,
    cover_photo_path: null,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    photos: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        album_id: '22222222-2222-4222-8222-222222222201',
        image_url: 'https://example.com/photo1.webp',
        storage_path: 'albums/2222/photo1.webp',
        caption: 'Upacara',
        width: 1200,
        height: 900,
        created_at: '2026-12-01T00:00:00.000Z',
      },
    ],
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockPathname = '/admin/siswa';
  document.body.style.overflow = '';
});

describe('StudentManager search, delete safety, & StudentFormModal portal', () => {
  it('matches absent_number 6 on "06" and "#06" without matching 16 or 26', () => {
    render(<StudentManager students={sampleStudents} />);
    const searchInput = screen.getByLabelText('Cari siswa');

    fireEvent.change(searchInput, { target: { value: '06' } });
    expect(screen.getByText('Citra Kirana')).toBeInTheDocument();
    expect(screen.queryByText('Dimas Pratama')).not.toBeInTheDocument();
    expect(screen.queryByText('Raka Putra')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '#06' } });
    expect(screen.getByText('Citra Kirana')).toBeInTheDocument();
    expect(screen.queryByText('Dimas Pratama')).not.toBeInTheDocument();
    expect(screen.queryByText('Raka Putra')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Bendahara' } });
    expect(screen.getByText('Citra Kirana')).toBeInTheDocument();
    expect(screen.queryByText('Dimas Pratama')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '16' } });
    expect(screen.getByText('Dimas Pratama')).toBeInTheDocument();
    expect(screen.queryByText('Citra Kirana')).not.toBeInTheDocument();
  });

  it('gives "Ya, Hapus" whitespace-nowrap and catches rejected deleteStudent calls', async () => {
    mockDeleteStudent.mockRejectedValueOnce(new Error('Network error'));
    render(<StudentManager students={sampleStudents} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Citra Kirana' }));
    const confirmBtn = screen.getByRole('button', { name: 'Ya, Hapus' });
    expect(confirmBtn).toHaveClass('whitespace-nowrap');

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('portals StudentFormModal under document.body and closes on Escape or backdrop click', () => {
    const { container } = render(<StudentManager students={sampleStudents} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tambah Siswa' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toBe(document.body);
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Tambah Siswa' }));
    const dialogReopened = screen.getByRole('dialog');
    fireEvent.click(dialogReopened);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('normalizes social URLs on submit and rejects dangerous schemes with an Indonesian error', async () => {
    mockCreateStudent.mockResolvedValueOnce({ ok: true });
    const onClose = vi.fn();
    const onSaved = vi.fn();

    render(
      <StudentFormModal
        open={true}
        student={null}
        onClose={onClose}
        onSaved={onSaved}
      />
    );

    fireEvent.change(screen.getByLabelText('Nomor Absen'), {
      target: { value: '7' },
    });
    fireEvent.change(screen.getByLabelText('Nama Lengkap'), {
      target: { value: 'Budi Santoso' },
    });
    fireEvent.change(screen.getByLabelText('Nama Panggilan'), {
      target: { value: 'Budi' },
    });
    fireEvent.change(screen.getByLabelText('Instagram'), {
      target: { value: 'javascript:alert(1)' },
    });

    fireEvent.submit(
      screen.getByRole('button', { name: 'Simpan Siswa' }).closest('form')!
    );

    await waitFor(() => {
      expect(mockCreateStudent).not.toHaveBeenCalled();
      expect(screen.getByText(/Instagram/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Instagram'), {
      target: { value: '@budi.santoso' },
    });
    fireEvent.submit(
      screen.getByRole('button', { name: 'Simpan Siswa' }).closest('form')!
    );

    await waitFor(() => {
      expect(mockCreateStudent).toHaveBeenCalledWith(
        expect.objectContaining({
          social_links_json: expect.objectContaining({
            instagram: 'https://instagram.com/budi.santoso',
          }),
        })
      );
    });
  });
});

describe('AlbumManager portal, Escape, break-words, & delete safety', () => {
  it('portals Buat Album Baru modal under document.body and closes on Escape and backdrop click', () => {
    const { container } = render(<AlbumManager albums={sampleAlbums} />);

    fireEvent.click(screen.getByRole('button', { name: 'Buat Album Baru' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toBe(document.body);
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Buat Album Baru' }));
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds break-words on album title and catches deleteAlbum / deletePhotoRecord rejections', async () => {
    mockDeletePhotoRecord.mockRejectedValueOnce(new Error('Gagal hapus foto'));
    render(<AlbumManager albums={sampleAlbums} />);

    const titleHeading = screen.getByRole('heading', {
      name: sampleAlbums[0].title,
    });
    expect(titleHeading).toHaveClass('break-words');

    fireEvent.click(
      screen.getByRole('button', { name: 'Hapus foto dari album' })
    );
    await waitFor(() => {
      expect(screen.getByText('Gagal hapus foto')).toBeInTheDocument();
    });
  });
});

describe('AdminSidebar mobile drawer & scrollability', () => {
  it('opens drawer via Buka menu admin, renders internal close button & overflow-y-auto, and closes on Escape', () => {
    render(<AdminSidebar adminEmail="admin@cleverzie.test" />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Buka menu admin' }));

    const drawer = screen.getByRole('dialog', { name: 'Menu navigasi admin' });
    expect(drawer).toHaveAttribute('aria-modal', 'true');
    expect(drawer).toHaveClass('overflow-y-auto');
    expect(document.body.style.overflow).toBe('hidden');

    const closeBtn = within(drawer).getByRole('button', {
      name: 'Tutup menu admin',
    });
    expect(closeBtn).toBeInTheDocument();

    const logoutBtn = within(drawer).getByRole('button', { name: 'Keluar' });
    expect(logoutBtn).toBeInTheDocument();
    const navContent = logoutBtn.closest('.overflow-y-auto');
    expect(navContent).not.toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('MultiUploadQueue whitespace-nowrap, disabled input, & unmount safety', () => {
  it('uses whitespace-nowrap on Pilih Banyak Foto, disables file input while running, and guards against unmount', async () => {
    let resolveCompression!: (value: {
      blob: Blob;
      width: number;
      height: number;
    }) => void;
    mockCompressImageToWebP.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCompression = resolve;
        })
    );

    const onUploaded = vi.fn();
    const { container, unmount } = render(
      <MultiUploadQueue albumId="album-1" onUploaded={onUploaded} />
    );

    const triggerBtn = screen.getByRole('button', {
      name: 'Pilih Banyak Foto',
    });
    expect(triggerBtn).toHaveClass('whitespace-nowrap');

    const fileInput = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    expect(fileInput).not.toBeNull();
    expect(fileInput).not.toBeDisabled();

    const file = new File(['abc'], 'foto.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(fileInput).toBeDisabled();
      expect(triggerBtn).toBeDisabled();
    });

    unmount();
    resolveCompression({
      blob: new Blob(['webp'], { type: 'image/webp' }),
      width: 800,
      height: 600,
    });

    await Promise.resolve();
    await Promise.resolve();

    expect(mockUploadMediaBlob).not.toHaveBeenCalled();
    expect(mockAddPhotoRecord).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
