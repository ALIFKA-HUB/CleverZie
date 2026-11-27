import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react';
import {
  BurnCountdown,
  formatRemainingTime,
} from '@/components/confess/BurnCountdown';
import { ConfessCard } from '@/components/confess/ConfessCard';
import { ConfessWallClient } from '@/components/confess/ConfessWallClient';
import { ReplySection } from '@/components/confess/ReplySection';
import { saveOpToken, getOpToken } from '@/lib/confess/op-storage';
import type { PublicConfess, Reply } from '@/types/database';

const resetTurnstileMock = vi.fn();

vi.mock('@marsidev/react-turnstile', async () => {
  const React = await import('react');
  return {
    Turnstile: React.forwardRef(function MockTurnstile(
      props: { onSuccess?: (token: string) => void },
      ref: React.ForwardedRef<{ reset: () => void }>
    ) {
      React.useImperativeHandle(ref, () => ({
        reset: resetTurnstileMock,
      }));
      return (
        <button
          type="button"
          data-testid="mock-turnstile"
          onClick={() => props.onSuccess?.('mock-turnstile-token')}
        >
          Verify
        </button>
      );
    }),
  };
});

describe('confess countdown & OP localStorage token helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats active HH:MM:SS countdown and flags <60m urgency', () => {
    const now = Date.parse('2026-11-27T10:00:00.000Z');
    const thirtyMin = formatRemainingTime('2026-11-27T10:30:05.000Z', now);
    expect(thirtyMin).toEqual({
      expired: false,
      formatted: '00:30:05',
      urgent: true,
    });

    const twoHours = formatRemainingTime('2026-11-27T12:00:00.000Z', now);
    expect(twoHours).toEqual({
      expired: false,
      formatted: '02:00:00',
      urgent: false,
    });

    const expired = formatRemainingTime('2026-11-27T09:59:59.000Z', now);
    expect(expired).toEqual({
      expired: true,
      formatted: '00:00:00',
      urgent: false,
    });
  });

  it('stores and retrieves OP tokens keyed by confess ID under clever_op_tokens', () => {
    saveOpToken('conf-1', 'raw-secret-1');
    expect(getOpToken('conf-1')).toBe('raw-secret-1');
    expect(getOpToken('conf-unknown')).toBeUndefined();

    const stored = JSON.parse(
      window.localStorage.getItem('clever_op_tokens') ?? '{}'
    );
    expect(stored).toEqual({ 'conf-1': 'raw-secret-1' });
  });

  it('invokes onExpire and disables actions when BurnCountdown hits 00:00:00', () => {
    vi.useFakeTimers();
    const baseNow = Date.parse('2026-11-27T10:00:00.000Z');
    vi.setSystemTime(baseNow);

    const onExpire = vi.fn();
    const burnConfess: PublicConfess = {
      id: 'burn-1',
      to_name: 'Anak RPL',
      message: 'Jangan lupa backup tugas sebelum jam 12.',
      is_burn: true,
      expires_at: '2026-11-27T10:00:02.000Z',
      created_at: '2026-11-27T09:00:00.000Z',
      reply_count: 1,
    };

    render(<ConfessCard confess={burnConfess} onExpire={onExpire} />);

    expect(screen.getByText('00:00:02')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Balas/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Unduh Kartu/i })
    ).toBeEnabled();

    act(() => {
      vi.advanceTimersByTime(2100);
    });

    expect(onExpire).toHaveBeenCalledWith('burn-1');
    expect(screen.getByText('Pesan ini telah hangus')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Unduh Kartu/i })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: /Balas/i })).toBeDisabled();
  });

  it('shows friendly banner and disables Tulis Confess button when isConfessOpen is false', () => {
    render(<ConfessWallClient initialConfesses={[]} isConfessOpen={false} />);

    expect(
      screen.getByText(/Pengiriman confess sedang ditutup sementara oleh admin/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Tulis Confess/i })
    ).toBeDisabled();
  });

  it('submits a reply with stored OP token and resets Turnstile', async () => {
    saveOpToken('conf-op-1', 'secret-op-token');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'rep-2',
        confess_id: 'conf-op-1',
        message: 'Ini balasan dari pengirim asli.',
        is_op: true,
        created_at: '2026-11-27T10:05:00.000Z',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const initialReplies: Reply[] = [
      {
        id: 'rep-1',
        confess_id: 'conf-op-1',
        message: 'Siapa nih?',
        is_op: false,
        created_at: '2026-11-27T10:01:00.000Z',
      },
    ];

    render(
      <ReplySection
        confessId="conf-op-1"
        initialReplies={initialReplies}
        isConfessOpen={true}
        isExpired={false}
      />
    );

    fireEvent.change(screen.getByLabelText(/Tulis balasan anonim/i), {
      target: { value: 'Ini balasan dari pengirim asli.' },
    });
    fireEvent.click(screen.getByTestId('mock-turnstile'));
    fireEvent.click(screen.getByRole('button', { name: /Kirim Balasan/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Ini balasan dari pengirim asli.')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Pengirim asli')).toBeInTheDocument();
    expect(resetTurnstileMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/confess/conf-op-1/replies',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          message: 'Ini balasan dari pengirim asli.',
          turnstile_token: 'mock-turnstile-token',
          op_token: 'secret-op-token',
        }),
      })
    );

    vi.unstubAllGlobals();
  });

  it('renders BurnCountdown cleanly without errors', () => {
    const now = Date.parse('2026-11-27T10:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    render(<BurnCountdown expiresAt="2026-11-27T11:00:00.000Z" />);
    expect(screen.getByText('01:00:00')).toBeInTheDocument();
  });

  it('opens DownloadCardModal with 3 templates, 9:16 & 1:1 switcher, and Burn stamp when Unduh Kartu is clicked', () => {
    const burnConfess: PublicConfess = {
      id: 'burn-modal-1',
      to_name: 'Teman Sebangku',
      message: 'Terima kasih sudah selalu pinjamkan pulpen.',
      is_burn: true,
      expires_at: '2099-11-27T10:00:00.000Z',
      created_at: '2026-11-27T09:00:00.000Z',
      reply_count: 1,
    };
    const replies: Reply[] = [
      {
        id: 'rep-modal-1',
        confess_id: 'burn-modal-1',
        message: 'Sama-sama, balikin tapi ya.',
        is_op: false,
        created_at: '2026-11-27T09:05:00.000Z',
      },
    ];

    render(<ConfessCard confess={burnConfess} replies={replies} />);
    fireEvent.click(screen.getByRole('button', { name: /Unduh Kartu/i }));

    expect(
      screen.getByRole('heading', { name: /Unduh Kartu Confess/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editorial' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Struk Belanja' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Catatan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '9:16 Story' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1:1 Feed' })).toBeInTheDocument();
    expect(screen.getByText('1/3 dipilih')).toBeInTheDocument();
    expect(
      screen.getAllByText('[ DISIMPAN SEBELUM HANGUS ]').length
    ).toBeGreaterThanOrEqual(1);
  });
});
