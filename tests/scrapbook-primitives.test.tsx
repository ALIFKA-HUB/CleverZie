import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TornPaperEdge } from '@/components/scrapbook/TornPaperEdge';
import { SpiralSpine } from '@/components/scrapbook/SpiralSpine';
import { ClassQuoteNote } from '@/components/scrapbook/ClassQuoteNote';
import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
import type { HomeStudentPreview } from '@/lib/public-data';

const makeStudent = (
  absent_number: number,
  full_name: string,
  quote: string | null
): HomeStudentPreview => ({
  id: `stu-${absent_number}`,
  absent_number,
  full_name,
  nickname: full_name.split(' ')[0] ?? full_name,
  role_title: null,
  quote,
  formal_photo_url: null,
  candid_photo_url: null,
});

describe('TornPaperEdge', () => {
  it('renders decorative top and bottom torn-edge masks hidden from screen readers', () => {
    const { container, rerender } = render(
      <TornPaperEdge position="top" fillClass="bg-subtle" />
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el.className).toContain('torn-edge-top');
    expect(el.className).toContain('bg-subtle');

    rerender(<TornPaperEdge position="bottom" fillClass="bg-surface" />);
    const updated = container.firstElementChild as HTMLElement;
    expect(updated.className).toContain('torn-edge-bottom');
    expect(updated.className).toContain('bg-surface');
  });
});

describe('SpiralSpine', () => {
  it('renders children and marks the decorative binding rail aria-hidden', () => {
    const { container } = render(
      <SpiralSpine>
        <section>Isi Scrapbook</section>
      </SpiralSpine>
    );
    expect(screen.getByText('Isi Scrapbook')).toBeInTheDocument();
    const hiddenRail = container.querySelector('.spiral-rail');
    expect(hiddenRail).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ClassQuoteNote', () => {
  it('returns null when no student has a non-empty quote', () => {
    const { container } = render(
      <ClassQuoteNote
        students={[
          makeStudent(1, 'Aditya Mahendra', null),
          makeStudent(2, 'Aisyah Nurul', '   '),
        ]}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders index 0 deterministically, links to /siswa, and cycles to another quote on click', () => {
    render(
      <ClassQuoteNote
        students={[
          makeStudent(1, 'Aditya Mahendra', 'Responsif di HP dulu.'),
          makeStudent(2, 'Aisyah Nurul', 'Spasi 4px itu kelihatan.'),
        ]}
      />
    );

    const quoteRegion = screen.getByText(/Responsif di HP dulu\./).closest('[aria-live]');
    expect(quoteRegion).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Aditya Mahendra')).toBeInTheDocument();
    expect(screen.getByText('#01')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Aditya Mahendra/i })).toHaveAttribute(
      'href',
      '/siswa'
    );

    fireEvent.click(screen.getByRole('button', { name: /Acak kutipan/i }));
    expect(screen.getByText(/Spasi 4px itu kelihatan\./)).toBeInTheDocument();
    expect(screen.getByText('Aisyah Nurul')).toBeInTheDocument();
    expect(screen.getByText('#02')).toBeInTheDocument();
  });

  it('hides the shuffle button when only one student has a quote', () => {
    render(
      <ClassQuoteNote
        students={[
          makeStudent(3, 'Alifka Rizky', 'Bikin website kelas dulu.'),
          makeStudent(4, 'Aulia Rahmadhani', ''),
        ]}
      />
    );

    expect(screen.getByText(/Bikin website kelas dulu\./)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Acak kutipan/i })
    ).not.toBeInTheDocument();
  });
});

describe('ScrapbookPageHeader', () => {
  it('renders h1 title, description, optional handwritten note, back link, and meta', () => {
    render(
      <ScrapbookPageHeader
        title="Profil Siswa"
        description="Daftar lengkap penghuni kelas."
        note="34 penghuni kelas"
        backLink={{ href: '/galeri', label: 'Kembali ke Galeri' }}
        meta={<span>34 siswa</span>}
      />
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Profil Siswa' })
    ).toBeInTheDocument();
    expect(screen.getByText('Daftar lengkap penghuni kelas.')).toBeInTheDocument();
    expect(screen.getByText('34 penghuni kelas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Kembali ke Galeri/i })).toHaveAttribute(
      'href',
      '/galeri'
    );
    expect(screen.getByText('34 siswa')).toBeInTheDocument();
  });
});
