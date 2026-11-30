'use client';

import { useEffect, useRef, useState } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { Fire, PaperPlaneTilt, X } from '@phosphor-icons/react';
import type { PublicConfess } from '@/types/database';
import type { BurnDuration } from '@/lib/security/burn-logic';
import { saveOpToken } from '@/lib/confess/op-storage';

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

interface CreateConfessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (confess: PublicConfess) => void;
}

const BURN_OPTIONS: Array<{ value: BurnDuration; label: string; hint: string }> =
  [
    {
      value: 'none',
      label: 'Permanen',
      hint: 'Tersimpan di arsip kelas',
    },
    {
      value: '6h',
      label: 'Hangus 6 Jam',
      hint: 'Hilang otomatis setelah 6 jam',
    },
    {
      value: '24h',
      label: 'Hangus 24 Jam',
      hint: 'Hilang otomatis setelah 24 jam',
    },
  ];

/**
 * Modal form to submit a new anonymous confess post with Burn After Reading options.
 */
export function CreateConfessModal({
  isOpen,
  onClose,
  onCreated,
}: CreateConfessModalProps) {
  const [toName, setToName] = useState('');
  const [message, setMessage] = useState('');
  const [burnDuration, setBurnDuration] = useState<BurnDuration>('none');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage(null);
      return;
    }
    setErrorMessage(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedTo = toName.trim();
    const trimmedMessage = message.trim();

    if (!trimmedTo) {
      setErrorMessage('Nama tujuan wajib diisi.');
      return;
    }

    if (trimmedMessage.length < 3) {
      setErrorMessage('Pesan minimal 3 karakter.');
      return;
    }

    if (!turnstileToken) {
      setErrorMessage('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/confess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to_name: trimmedTo,
          message: trimmedMessage,
          burn_duration: burnDuration,
          turnstile_token: turnstileToken,
        }),
      });

      const payload = (await response.json()) as {
        id?: string;
        op_token?: string;
        expires_at?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.id) {
        setErrorMessage(payload.error ?? 'Gagal mengirim pesan confess.');
        setTurnstileToken('');
        turnstileRef.current?.reset();
        return;
      }

      if (payload.op_token) {
        saveOpToken(payload.id, payload.op_token);
      }

      const created: PublicConfess = {
        id: payload.id,
        to_name: trimmedTo,
        message: trimmedMessage,
        is_burn: burnDuration !== 'none',
        expires_at: payload.expires_at ?? null,
        created_at: new Date().toISOString(),
        reply_count: 0,
      };

      setToName('');
      setMessage('');
      setBurnDuration('none');
      setTurnstileToken('');
      turnstileRef.current?.reset();
      onCreated(created);
      onClose();
    } catch {
      setErrorMessage('Koneksi bermasalah. Silakan coba lagi.');
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-scrim p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-confess-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-hairline bg-surface p-6 modal-panel-shadow max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <h2
              id="create-confess-title"
              className="font-serif text-2xl text-ink"
            >
              Tulis Confess Anonim
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Token pengirim asli disimpan di peramban ini agar kamu bisa membalas thread sebagai pengirim awal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup modal"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline bg-paper text-ink hover:bg-subtle transition-colors"
          >
            <X size={20} weight="regular" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="confess-to-name"
              className="block text-sm font-medium text-ink"
            >
              Untuk siapa
            </label>
            <input
              id="confess-to-name"
              type="text"
              maxLength={50}
              required
              value={toName}
              onChange={(event) => setToName(event.target.value)}
              placeholder="Misalnya: Anak pojok belakang"
              className="mt-1.5 h-11 w-full rounded-lg border border-hairline bg-paper px-3.5 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="confess-message"
                className="block text-sm font-medium text-ink"
              >
                Isi pesan
              </label>
              <span className="tabular-nums text-xs text-ink-muted">
                {message.length}/400
              </span>
            </div>
            <textarea
              id="confess-message"
              rows={4}
              maxLength={400}
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tulis pesan, terima kasih, atau pengakuan singkatmu di sini."
              className="mt-1.5 w-full rounded-lg border border-hairline bg-paper p-3.5 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-ink">
              Ketahanan pesan
            </span>
            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {BURN_OPTIONS.map((option) => {
                const active = burnDuration === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setBurnDuration(option.value)}
                    aria-pressed={active}
                    className={`flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                      active
                        ? option.value === 'none'
                          ? 'border-accent bg-accent-soft text-ink'
                          : 'sticky-burn burn-border text-ink'
                        : 'border-hairline bg-paper text-ink hover:bg-subtle'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                      {option.value !== 'none' ? (
                        <Fire
                          size={14}
                          weight="regular"
                          className="burn-ink"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{option.label}</span>
                    </span>
                    <span className="text-xs text-ink-muted">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1">
            <Turnstile
              ref={turnstileRef}
              siteKey={TURNSTILE_SITE_KEY}
              options={{ size: 'compact', theme: 'light' }}
              onSuccess={(token) => {
                setTurnstileToken(token);
                setErrorMessage(null);
              }}
              onExpire={() => setTurnstileToken('')}
              onError={() => setTurnstileToken('')}
            />
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border burn-border sticky-burn px-3.5 py-2.5 text-sm burn-ink"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-11 rounded-lg border border-hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-subtle transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Confess'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
