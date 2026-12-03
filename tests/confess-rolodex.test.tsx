import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ConfessBand } from '@/components/home/ConfessBand';
import {
  ROLODEX_TAB_CLASSES,
  formatRolodexIndex,
  stepRolodexIndex,
  getTabOffsetPercent,
} from '@/components/home/rolodex-helpers';
import type { PublicConfess } from '@/types/database';

const SAMPLE_CONFESSES: PublicConfess[] = [
  {
    id: 'conf-1',
    to_name: 'Anak Pojok Belakang',
    message: 'Makasih hotspotnya tiap jam kosong.',
    is_burn: true,
    expires_at: '2026-12-04T00:00:00.000Z',
    created_at: '2026-12-03T10:00:00.000Z',
    reply_count: 2,
  },
  {
    id: 'conf-2',
    to_name: 'Tim Piket Jumat',
    message: 'Jangan lupa nyapu sebelum wali kelas datang.',
    is_burn: false,
    expires_at: null,
    created_at: '2026-12-03T09:00:00.000Z',
    reply_count: 5,
  },
  {
    id: 'conf-3',
    to_name: 'Pawang Proyektor',
    message: 'Salute banget tiap presentasi selalu nolongin kabel HDMI.',
    is_burn: false,
    expires_at: null,
    created_at: '2026-12-03T08:00:00.000Z',
    reply_count: 1,
  },
];

afterEach(() => {
  vi.useRealTimers();
});

describe('rolodex-helpers', () => {
  it('formats 0-based index into 2-digit 1-based tab label', () => {
    expect(formatRolodexIndex(0)).toBe('01');
    expect(formatRolodexIndex(5)).toBe('06');
  });

  it('wraps index forward and backward cleanly', () => {
    expect(stepRolodexIndex(0, 1, 6)).toBe(1);
    expect(stepRolodexIndex(5, 1, 6)).toBe(0);
    expect(stepRolodexIndex(0, -1, 6)).toBe(5);
    expect(stepRolodexIndex(0, 1, 1)).toBe(0);
    expect(stepRolodexIndex(0, 1, 0)).toBe(0);
  });

  it('provides 6 distinct tab classes and bounded tab offsets', () => {
    expect(ROLODEX_TAB_CLASSES).toHaveLength(6);
    const offsets = [0, 1, 2, 3, 4, 5].map((i) => getTabOffsetPercent(i, 6));
    expect(offsets[0]).toBeGreaterThanOrEqual(4);
    expect(offsets[5]).toBeLessThanOrEqual(82);
    expect(offsets[5]).toBeGreaterThan(offsets[0]);
  });
});

describe('ConfessBand Rolodex', () => {
  it('navigates cards via rotary knobs and index tabs with synced counter', () => {
    render(
      <ConfessBand
        confesses={SAMPLE_CONFESSES}
        burnCount={1}
        isConfessOpen={true}
      />
    );

    expect(screen.getByText('01 / 03')).toBeInTheDocument();
    expect(screen.getByText('Untuk: Anak Pojok Belakang')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Kartu confess berikutnya' })
    );
    expect(screen.getByText('02 / 03')).toBeInTheDocument();
    expect(screen.getByText('Untuk: Tim Piket Jumat')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Kartu confess sebelumnya' })
    );
    expect(screen.getByText('01 / 03')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('tab', { name: /Kartu 03 untuk Pawang Proyektor/i })
    );
    expect(screen.getByText('03 / 03')).toBeInTheDocument();
    expect(screen.getByText('Untuk: Pawang Proyektor')).toBeInTheDocument();
  });

  it('tears off active card into an in-place detail dialog and closes on Escape', () => {
    vi.useFakeTimers();

    render(
      <ConfessBand
        confesses={SAMPLE_CONFESSES}
        burnCount={1}
        isConfessOpen={true}
      />
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tarik dan baca confess untuk Anak Pojok Belakang/i,
      })
    );

    act(() => {
      vi.advanceTimersByTime(400);
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Buka utas & balas/i })
    ).toHaveAttribute('href', '/confess/conf-1');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders empty state when no confesses exist', () => {
    render(
      <ConfessBand confesses={[]} burnCount={0} isConfessOpen={true} />
    );

    expect(
      screen.getByText('Belum ada pesan yang ditempel hari ini.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tulis Pesan Pertama' })
    ).toHaveAttribute('href', '/confess?compose=1');
  });
});
