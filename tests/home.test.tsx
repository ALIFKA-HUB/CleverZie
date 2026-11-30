import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StageSplitHero } from '@/components/home/StageSplitHero';
import { StudentFilmstrip } from '@/components/home/StudentFilmstrip';
import { ColophonLedger } from '@/components/home/ColophonLedger';
import { FeaturedAlbums } from '@/components/home/FeaturedAlbums';
import { ConfessBand } from '@/components/home/ConfessBand';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import type { HomeStudentPreview } from '@/lib/public-data';
import type { Album, PublicConfess, SiteSettings } from '@/types/database';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

const baseSettings: SiteSettings = {
  id: 1,
  class_name: 'XII PPLG - RPL 1',
  edition_label: 'Cleverzie, edisi 2026/2027',
  tagline: 'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
  homeroom_teacher: 'Ibu Siti',
  hero_image_url: null,
  hero_image_path: null,
  instagram_url: null,
  core_committee_json: [
    { role: 'Ketua Kelas', name: 'Alifka' },
    { role: 'Wakil Ketua', name: 'Nony' },
  ],
  is_confess_open: true,
  updated_at: '2026-11-27T00:00:00.000Z',
};

describe('StageSplitHero', () => {
  it('renders class name, edition label, primary CTA, and stand-in photo slot when hero_image_url is null', () => {
    render(<StageSplitHero settings={baseSettings} />);

    expect(screen.getByRole('heading', { name: 'XII PPLG - RPL 1' })).toBeInTheDocument();
    expect(screen.getByText('Cleverzie, edisi 2026/2027')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jelajahi Siswa' })).toHaveAttribute('href', '/siswa');
    expect(screen.getByRole('link', { name: 'Buka Confess' })).toHaveAttribute('href', '/confess');
    expect(screen.getByText(/Slot foto angkatan/i)).toBeInTheDocument();
  });
});

describe('StudentFilmstrip', () => {
  it('renders classmate portraits, numbers, and link to full directory', () => {
    const students: HomeStudentPreview[] = [
      {
        id: 'stu-1',
        absent_number: 1,
        full_name: 'Aditya Mahendra Pratama',
        nickname: 'Adit',
        role_title: 'Frontend Enthusiast',
        quote: 'Yang penting responsif dulu.',
        formal_photo_url: null,
        candid_photo_url: null,
      },
      {
        id: 'stu-2',
        absent_number: 2,
        full_name: 'Aisyah Nurul Hidayah',
        nickname: 'Aisyah',
        role_title: 'UI/UX Designer',
        quote: 'Spasi 4px itu kelihatan.',
        formal_photo_url: null,
        candid_photo_url: null,
      },
    ];

    render(<StudentFilmstrip students={students} totalCount={34} />);

    expect(screen.getByText('34 Wajah, Satu Ruangan')).toBeInTheDocument();
    expect(screen.getByText('Aditya Mahendra Pratama')).toBeInTheDocument();
    expect(screen.getByText('Aisyah Nurul Hidayah')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Lihat semua 34 siswa/i })
    ).toHaveAttribute('href', '/siswa');
  });
});

describe('ColophonLedger', () => {
  it('renders homeroom teacher, committee members, and tabular counts', () => {
    render(
      <ColophonLedger
        settings={baseSettings}
        studentCount={34}
        albumCount={6}
      />
    );

    expect(screen.getByText('Ibu Siti')).toBeInTheDocument();
    expect(screen.getByText('Ketua Kelas')).toBeInTheDocument();
    expect(screen.getByText('Alifka')).toBeInTheDocument();
    expect(screen.getByText('34')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });
});

describe('FeaturedAlbums', () => {
  it('renders featured albums and Arsip Aib shortcut', () => {
    const albums: Album[] = [
      {
        id: 'alb-1',
        slug: 'studi-tour-bandung',
        title: 'Studi Tour Bandung',
        category: 'acara',
        event_date: '2026-09-12',
        description: 'Perjalanan tiga hari dua malam.',
        cover_photo_url: null,
        cover_photo_path: null,
        created_at: '2026-09-12T00:00:00.000Z',
        updated_at: '2026-09-12T00:00:00.000Z',
        photo_count: 14,
      },
    ];

    render(<FeaturedAlbums albums={albums} />);

    expect(screen.getByRole('link', { name: /Studi Tour Bandung/i })).toHaveAttribute(
      'href',
      '/galeri/studi-tour-bandung'
    );
    expect(screen.getByRole('link', { name: /Buka Arsip Aib/i })).toHaveAttribute(
      'href',
      '/galeri?kategori=aib'
    );
  });
});

describe('ConfessBand', () => {
  it('renders active confesses and burn badge when present', () => {
    const confesses: PublicConfess[] = [
      {
        id: 'conf-1',
        to_name: 'Anak Pojok Belakang',
        message: 'Makasih hotspotnya tiap jam kosong.',
        is_burn: true,
        expires_at: '2026-11-28T00:00:00.000Z',
        created_at: '2026-11-27T00:00:00.000Z',
        reply_count: 2,
      },
    ];

    render(
      <ConfessBand
        confesses={confesses}
        burnCount={1}
        isConfessOpen={true}
      />
    );

    expect(screen.getByText('Untuk: Anak Pojok Belakang')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('pesan mau hangus')).toBeInTheDocument();
  });
});

describe('PublicNavbar & PublicFooter', () => {
  it('renders navigation links without em-dashes and footer admin link', () => {
    render(
      <>
        <PublicNavbar />
        <PublicFooter
          editionLabel="Cleverzie, edisi 2026/2027"
          instagramUrl="https://instagram.com/cleverzie"
        />
      </>
    );

    expect(screen.getAllByRole('link', { name: /Beranda/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Siswa/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Galeri/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /Confess/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: 'Pengurus' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: /Instagram/i })).toHaveAttribute(
      'href',
      'https://instagram.com/cleverzie'
    );
  });
});
