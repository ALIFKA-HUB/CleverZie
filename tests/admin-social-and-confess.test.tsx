import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { normalizeSocialUrl } from '@/lib/url-safety';
import { extractSafeSocialLinks } from '@/components/students/student-helpers';
import { PublicFooter } from '@/components/layout/PublicFooter';
import {
  ConfessModerator,
  type ConfessWithReplies,
} from '@/components/admin/ConfessModerator';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import type { SiteSettings } from '@/types/database';

const mockRefresh = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    push: mockPush,
  }),
  usePathname: () => '/',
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

const mockToggleConfessOpen = vi.fn();
const mockDeleteConfess = vi.fn();
const mockDeleteReply = vi.fn();

vi.mock('@/actions/confess-admin', () => ({
  toggleConfessOpen: (...args: unknown[]) => mockToggleConfessOpen(...args),
  deleteConfess: (...args: unknown[]) => mockDeleteConfess(...args),
  deleteReply: (...args: unknown[]) => mockDeleteReply(...args),
}));

const mockUpdateSiteSettings = vi.fn();

vi.mock('@/actions/settings', () => ({
  updateSiteSettings: (...args: unknown[]) => mockUpdateSiteSettings(...args),
}));

const mockSignInAdmin = vi.fn();

vi.mock('@/actions/auth', () => ({
  signInAdmin: (...args: unknown[]) => mockSignInAdmin(...args),
}));

vi.mock('@/lib/supabase/client', () => ({
  createBrowserSupabaseClient: () => ({}),
}));

vi.mock('@/lib/media/compress', () => ({
  compressImageToWebP: vi.fn(),
}));

vi.mock('@/lib/media/storage', () => ({
  uploadMediaBlob: vi.fn(),
  removeStorageObjects: vi.fn(),
}));

const baseSettings: SiteSettings = {
  id: 1,
  class_name: 'XII PPLG - RPL 1',
  edition_label: 'Cleverzie, edisi 2026/2027',
  tagline: 'Arsip tiga tahun satu ruangan.',
  homeroom_teacher: 'Ibu Siti',
  hero_image_url: null,
  hero_image_path: null,
  instagram_url: null,
  core_committee_json: [{ role: 'Ketua Kelas', name: 'Alifka' }],
  is_confess_open: true,
  updated_at: '2026-12-01T10:00:00.000Z',
};

describe('normalizeSocialUrl & extractSafeSocialLinks', () => {
  it('normalizes handles and bare domains to canonical https URLs', () => {
    expect(normalizeSocialUrl('@alifka.rr', 'instagram')).toBe(
      'https://instagram.com/alifka.rr'
    );
    expect(normalizeSocialUrl('@alifka', 'tiktok')).toBe(
      'https://www.tiktok.com/@alifka'
    );
    expect(normalizeSocialUrl('alifka-hub', 'github')).toBe(
      'https://github.com/alifka-hub'
    );
    expect(normalizeSocialUrl('@alifka', 'x')).toBe('https://x.com/alifka');
    expect(normalizeSocialUrl('instagram.com/alifka.rr', 'instagram')).toBe(
      'https://instagram.com/alifka.rr'
    );

    const websiteResult = normalizeSocialUrl('cleverzie.vercel.app', 'website');
    expect(
      websiteResult === 'https://cleverzie.vercel.app/' ||
        websiteResult === 'https://cleverzie.vercel.app'
    ).toBe(true);
  });

  it('preserves valid https URLs and rejects dangerous schemes, spaces, and invalid handles', () => {
    expect(
      normalizeSocialUrl('https://instagram.com/cleverzie/', 'instagram')
    ).toBe('https://instagram.com/cleverzie/');
    expect(normalizeSocialUrl('javascript:alert(1)', 'instagram')).toBeNull();
    expect(normalizeSocialUrl('data:text/html,<script>', 'website')).toBeNull();
    expect(normalizeSocialUrl('vbscript:msgbox(1)', 'x')).toBeNull();
    expect(normalizeSocialUrl('file:///etc/passwd', 'website')).toBeNull();
    expect(normalizeSocialUrl('alifka invalid', 'instagram')).toBeNull();
    expect(normalizeSocialUrl('bad$handle', 'github')).toBeNull();
    expect(normalizeSocialUrl('alifka\nfoo', 'instagram')).toBeNull();
    expect(normalizeSocialUrl('alifka\x00test', 'instagram')).toBeNull();
    expect(normalizeSocialUrl('   ', 'instagram')).toBeNull();
  });

  it('extractSafeSocialLinks normalizes handles into safe https links', () => {
    const links = extractSafeSocialLinks({
      instagram: '@alifka.rr',
      github: 'alifka-hub',
      tiktok: 'javascript:alert(1)',
    });

    expect(links).toEqual([
      {
        key: 'instagram',
        label: 'Instagram',
        url: 'https://instagram.com/alifka.rr',
      },
      {
        key: 'github',
        label: 'GitHub',
        url: 'https://github.com/alifka-hub',
      },
    ]);
  });

  it('PublicFooter normalizes instagram handle into canonical Instagram URL', () => {
    render(
      <PublicFooter
        editionLabel="Cleverzie, edisi 2026/2027"
        instagramUrl="@cleverzie"
      />
    );
    expect(screen.getByRole('link', { name: /Instagram/i })).toHaveAttribute(
      'href',
      'https://instagram.com/cleverzie'
    );
  });
});

describe('ConfessModerator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('formats timestamps in Asia/Jakarta and renders Burn expiry status', () => {
    const pastIso = '2020-01-01T00:00:00.000Z';
    const futureIso = '2099-05-10T10:30:00.000Z';
    const createdIso = '2026-12-04T10:00:00.000Z';

    const expectedCreated = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(createdIso));

    const expectedFuture = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(futureIso));

    const confesses: ConfessWithReplies[] = [
      {
        id: 'c-past',
        to_name: 'Kelas',
        message: 'Pesan lama sudah hangus',
        is_burn: true,
        expires_at: pastIso,
        created_at: createdIso,
        replies: [],
      },
      {
        id: 'c-future',
        to_name: 'Teman',
        message: 'Pesan aktif sebentar lagi',
        is_burn: true,
        expires_at: futureIso,
        created_at: createdIso,
        replies: [],
      },
    ];

    render(
      <ConfessModerator confesses={confesses} initialConfessOpen={true} />
    );

    expect(
      screen.getAllByText((content) => content.includes(expectedCreated)).length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Sudah hangus')).toBeInTheDocument();
    expect(
      screen.getByText((content) => content.includes(`Hangus ${expectedFuture}`))
    ).toBeInTheDocument();
  });

  it('recovers loading state cleanly when toggleConfessOpen or deleteConfess throws', async () => {
    mockToggleConfessOpen.mockRejectedValueOnce(new Error('Network down'));
    mockDeleteConfess.mockRejectedValueOnce(new Error('Delete failed'));

    const confesses: ConfessWithReplies[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        to_name: 'Alifka',
        message: 'Semangat terus!',
        is_burn: false,
        expires_at: null,
        created_at: '2026-12-04T10:00:00.000Z',
        replies: [],
      },
    ];

    render(
      <ConfessModerator confesses={confesses} initialConfessOpen={true} />
    );

    const toggleBtn = screen.getByRole('button', {
      name: /Status Confess/i,
    });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(screen.getByText('Network down')).toBeInTheDocument();
    });
    expect(toggleBtn).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Hapus Confess/i }));
    const confirmBtn = screen.getByRole('button', { name: 'Ya, Hapus' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText('Delete failed')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Ya, Hapus' })).not.toBeDisabled();
  });
});

describe('SettingsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disables submit button and renders role="alert" banner when loadError is passed', () => {
    const loadErrorMessage =
      'Gagal memuat pengaturan dari database. Muat ulang halaman sebelum menyimpan agar data produksi tidak tertimpa.';
    render(
      <SettingsForm
        initialSettings={baseSettings}
        loadError={loadErrorMessage}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(loadErrorMessage);
    expect(
      screen.getByRole('button', { name: /Simpan Pengaturan/i })
    ).toBeDisabled();
  });

  it('shows validation error and blocks submit when a committee row is incomplete', async () => {
    render(<SettingsForm initialSettings={baseSettings} />);

    fireEvent.click(screen.getByRole('button', { name: /Tambah Baris/i }));
    const roleInput = screen.getByLabelText('Jabatan pengurus 2');
    fireEvent.change(roleInput, { target: { value: 'Sekretaris' } });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Pengaturan/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Lengkapi jabatan dan nama pengurus inti, atau kosongkan keduanya.'
        )
      ).toBeInTheDocument();
    });
    expect(mockUpdateSiteSettings).not.toHaveBeenCalled();
  });

  it('rejects invalid instagram handle and normalizes valid handle before submit', async () => {
    mockUpdateSiteSettings.mockResolvedValueOnce({
      ok: true,
      data: {
        ...baseSettings,
        instagram_url: 'https://instagram.com/cleverzie',
      },
    });

    render(<SettingsForm initialSettings={baseSettings} />);

    const igInput = screen.getByLabelText(/Tautan Instagram Kelas/i);
    fireEvent.change(igInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Pengaturan/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Format Instagram kelas tidak valid.')
      ).toBeInTheDocument();
    });
    expect(mockUpdateSiteSettings).not.toHaveBeenCalled();

    fireEvent.change(igInput, { target: { value: '@cleverzie' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Pengaturan/i }));

    await waitFor(() => {
      expect(mockUpdateSiteSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          instagram_url: 'https://instagram.com/cleverzie',
        })
      );
    });
  });
});

describe('AdminLoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('handles thrown signInAdmin error cleanly with role="alert" and re-enables button', async () => {
    mockSignInAdmin.mockRejectedValueOnce(new Error('Server unreachable'));

    render(<AdminLoginForm />);

    fireEvent.change(screen.getByLabelText(/Email Pengurus/i), {
      target: { value: 'admin@cleverzie.id' },
    });
    fireEvent.change(screen.getByLabelText(/Kata Sandi/i), {
      target: { value: 'secret123' },
    });

    const submitBtn = screen.getByRole('button', {
      name: /Masuk ke Dashboard/i,
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Server unreachable');
    });
    expect(submitBtn).not.toBeDisabled();
  });
});
