import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  resolveStudentPhotos,
  filterStudents,
} from '@/components/students/student-helpers';
import { StudentGrid } from '@/components/students/StudentGrid';
import type { Student } from '@/types/database';

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    const imgProps = { ...props };
    delete imgProps.fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...imgProps} alt={props.alt ?? ''} />;
  },
}));

const sampleStudents: Student[] = [
  {
    id: '1',
    absent_number: 1,
    full_name: 'Alifka Areiga',
    nickname: 'Alips',
    birth_date: '2009-04-12',
    role_title: 'Ketua Kelas',
    quote: 'Jangan lupa nyalakan hotspot sebelum bel masuk.',
    formal_photo_url: 'https://example.supabase.co/storage/v1/object/public/class-media/alifka-formal.webp',
    formal_photo_path: 'students/alifka-formal.webp',
    candid_photo_url: 'https://example.supabase.co/storage/v1/object/public/class-media/alifka-candid.webp',
    candid_photo_path: 'students/alifka-candid.webp',
    social_links_json: { instagram: 'https://instagram.com/alips' },
    created_at: '2026-11-27T00:00:00.000Z',
    updated_at: '2026-11-27T00:00:00.000Z',
  },
  {
    id: '2',
    absent_number: 2,
    full_name: 'Nony Zeina',
    nickname: 'Nony',
    birth_date: null,
    role_title: null,
    quote: null,
    formal_photo_url: null,
    formal_photo_path: null,
    candid_photo_url: null,
    candid_photo_path: null,
    social_links_json: {},
    created_at: '2026-11-27T00:00:00.000Z',
    updated_at: '2026-11-27T00:00:00.000Z',
  },
];

describe('student display & search helpers', () => {
  it('falls back gracefully to formal photo when candid photo is null', () => {
    const res = resolveStudentPhotos('https://example.supabase.co/formal.webp', null);
    expect(res.formal).toBe('https://example.supabase.co/formal.webp');
    expect(res.candid).toBe('https://example.supabase.co/formal.webp');
    expect(res.hasDistinctCandid).toBe(false);
  });

  it('handles completely empty photo slots without broken URLs', () => {
    const res = resolveStudentPhotos(null, null);
    expect(res.formal).toBeNull();
    expect(res.candid).toBeNull();
  });

  it('filters students by full_name or nickname case-insensitively', () => {
    expect(filterStudents(sampleStudents, 'alips')).toHaveLength(1);
    expect(filterStudents(sampleStudents, 'ZEINA')).toHaveLength(1);
    expect(filterStudents(sampleStudents, '   ')).toHaveLength(2);
  });
});

describe('StudentGrid & StudentDetailModal', () => {
  it('renders accessible search label, filters cards, toggles candid view, and opens detail modal', () => {
    render(<StudentGrid students={sampleStudents} />);

    const searchInput = screen.getByLabelText('Cari nama lengkap atau panggilan');
    expect(searchInput).toBeInTheDocument();
    expect(screen.getByText('#01')).toBeInTheDocument();
    expect(screen.getByText('#02')).toBeInTheDocument();

    const toggleBtn = screen.getByRole('button', {
      name: 'Lihat sisi lain Alifka Areiga',
    });
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(searchInput, { target: { value: 'Nony' } });
    expect(screen.queryByText('Alifka Areiga')).not.toBeInTheDocument();
    expect(screen.getByText('Nony Zeina')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buka detail Alifka Areiga' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Foto Formal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sisi Lain' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Instagram/i })).toHaveAttribute(
      'href',
      'https://instagram.com/alips'
    );
  });
});
