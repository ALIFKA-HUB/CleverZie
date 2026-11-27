'use client';

import { useEffect, useRef, useState } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import type { Reply } from '@/types/database';
import { getOpToken } from '@/lib/confess/op-storage';
import { formatRelativeTime } from '@/lib/confess/format-time';

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

interface ReplySectionProps {
  confessId: string;
  initialReplies: Reply[];
  isConfessOpen: boolean;
  isExpired: boolean;
  onReplyAdded?: (reply: Reply) => void;
  onExpiredFromServer?: () => void;
}

/**
 * Interactive reply thread and anonymous reply form with OP token recognition.
 */
export function ReplySection({
  confessId,
  initialReplies,
  isConfessOpen,
  isExpired,
  onReplyAdded,
  onExpiredFromServer,
}: ReplySectionProps) {
  const [replies, setReplies] = useState<Reply[]>(initialReplies);
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [hasOpToken, setHasOpToken] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);

  useEffect(() => {
    setHasOpToken(Boolean(getOpToken(confessId)));
  }, [confessId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (isExpired) {
      setErrorMessage('Pesan confess ini sudah hangus.');
      return;
    }

    const trimmed = message.trim();
    if (!trimmed) {
      setErrorMessage('Balasan tidak boleh kosong.');
      return;
    }

    if (!turnstileToken) {
      setErrorMessage('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const opToken = getOpToken(confessId);
      const response = await fetch(`/api/confess/${confessId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          turnstile_token: turnstileToken,
          ...(opToken ? { op_token: opToken } : {}),
        }),
      });

      const payload = (await response.json()) as Partial<Reply> & {
        error?: string;
      };

      if (response.status === 410) {
        onExpiredFromServer?.();
        setErrorMessage(payload.error ?? 'Pesan confess ini sudah hangus.');
        setTurnstileToken('');
        turnstileRef.current?.reset();
        return;
      }

      if (!response.ok || !payload.id || !payload.message) {
        setErrorMessage(payload.error ?? 'Gagal mengirim balasan.');
        setTurnstileToken('');
        turnstileRef.current?.reset();
        return;
      }

      const newReply: Reply = {
        id: payload.id,
        confess_id: payload.confess_id ?? confessId,
        message: payload.message,
        is_op: Boolean(payload.is_op),
        created_at: payload.created_at ?? new Date().toISOString(),
      };

      setReplies((prev) => [...prev, newReply]);
      onReplyAdded?.(newReply);
      setMessage('');
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } catch {
      setErrorMessage('Koneksi bermasalah. Silakan coba lagi.');
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  const canReply = isConfessOpen && !isExpired;

  return (
    <section aria-labelledby="reply-section-heading" className="mt-8 space-y-6">
      <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-3">
        <h2 id="reply-section-heading" className="font-serif text-2xl text-ink">
          Balasan Thread
        </h2>
        <span className="font-mono tabular-nums text-sm text-ink-muted">
          {replies.length} balasan
        </span>
      </div>

      {replies.length === 0 ? (
        <div className="rounded-[4px] border border-hairline bg-surface p-5 text-sm text-ink-muted">
          Belum ada balasan. Jadilah yang pertama menanggapi pesan ini.
        </div>
      ) : (
        <ol className="space-y-4 border-l border-hairline pl-4">
          {replies.map((reply) => (
            <li
              key={reply.id}
              className="rounded-[4px] border border-hairline bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {reply.is_op ? (
                    <span className="rounded-sm bg-ink px-2 py-0.5 text-xs font-medium text-surface">
                      Pengirim asli
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-ink-muted">
                      Anonim
                    </span>
                  )}
                </div>
                <span className="text-xs text-ink-muted">
                  {formatRelativeTime(reply.created_at)}
                </span>
              </div>
              <p className="mt-2 font-sans text-base leading-relaxed text-ink whitespace-pre-wrap break-words max-w-[65ch]">
                {reply.message}
              </p>
            </li>
          ))}
        </ol>
      )}

      {!isConfessOpen ? (
        <div className="rounded-lg border border-hairline bg-subtle p-4 text-sm text-ink-muted">
          Pengiriman confess dan balasan sedang ditutup sementara oleh admin.
        </div>
      ) : isExpired ? (
        <div className="rounded-lg border border-accent/40 bg-accent-soft p-4 text-sm text-accent">
          Pesan ini telah hangus sehingga balasan baru tidak dapat dikirim.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-[4px] border border-hairline bg-surface p-5 space-y-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reply-message"
                className="block text-sm font-medium text-ink"
              >
                Tulis balasan anonim
              </label>
              <span className="font-mono tabular-nums text-xs text-ink-muted">
                {message.length}/250
              </span>
            </div>
            {hasOpToken ? (
              <p className="mt-1 text-xs text-ink-muted">
                Token pengirim asli terdeteksi di peramban ini. Balasanmu akan ditandai sebagai Pengirim asli.
              </p>
            ) : null}
            <textarea
              id="reply-message"
              rows={3}
              maxLength={250}
              required
              disabled={!canReply || isSubmitting}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tulis balasan singkat dan sopan di sini."
              className="mt-2 w-full rounded-lg border border-hairline bg-paper p-3.5 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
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
              className="rounded-lg border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-sm text-accent"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canReply || isSubmitting}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Balasan'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
