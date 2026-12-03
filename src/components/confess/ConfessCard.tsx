'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  ChatCircle,
  DownloadSimple,
  Fire,
} from '@phosphor-icons/react';
import type { PublicConfess, Reply } from '@/types/database';
import { formatRelativeTime } from '@/lib/confess/format-time';
import { isConfessExpired } from '@/lib/security/burn-logic';
import { BurnCountdown } from './BurnCountdown';
import { DownloadCardModal } from './DownloadCardModal';

interface ConfessCardProps {
  confess: PublicConfess;
  index?: number;
  replies?: Reply[];
  onExpire?: (confessId: string) => void;
  onDownloadClick?: (confess: PublicConfess) => void;
  showReplyLink?: boolean;
}

const CONFESS_CARD_TAPES = [
  'washi-tape -rotate-2',
  'washi-tape-alt rotate-2',
  'washi-tape-mint -rotate-1',
] as const;

const CONFESS_CARD_PAPERS = [
  'sticky-yellow -rotate-[0.7deg]',
  'sticky-mint rotate-[0.7deg]',
  'sticky-sky -rotate-[0.5deg]',
] as const;

/**
 * Displays a single public confess card with optional Burn countdown and actions.
 */
export function ConfessCard({
  confess,
  index = 0,
  replies,
  onExpire,
  onDownloadClick,
  showReplyLink = true,
}: ConfessCardProps) {
  const [expired, setExpired] = useState<boolean>(() =>
    confess.is_burn && confess.expires_at
      ? isConfessExpired(confess.expires_at)
      : false
  );
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const handleExpire = useCallback(() => {
    setExpired(true);
    onExpire?.(confess.id);
  }, [confess.id, onExpire]);

  const handleOpenDownload = () => {
    if (onDownloadClick) {
      onDownloadClick(confess);
      return;
    }
    setIsDownloadOpen(true);
  };

  const replyCount = confess.reply_count ?? 0;
  const tapeClass = confess.is_burn
    ? 'washi-tape -rotate-2'
    : CONFESS_CARD_TAPES[index % CONFESS_CARD_TAPES.length];
  const paperStyle = confess.is_burn
    ? 'sticky-burn rotate-[0.6deg]'
    : CONFESS_CARD_PAPERS[index % CONFESS_CARD_PAPERS.length];

  return (
    <>
      <article
        className={`relative flex flex-col justify-between rounded-sm border p-5 pt-7 sm:p-6 sm:pt-8 polaroid-print transition-transform duration-200 hover:rotate-0 motion-reduce:transform-none ${paperStyle}`}
      >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-14 ${tapeClass}`}
      />
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-hairline pb-3">
          <div className="min-w-0">
            <h2 className="font-hand text-2xl sm:text-[1.75rem] leading-tight text-ink break-words">
              Untuk: {confess.to_name}
            </h2>
            <p className="font-sans text-[13px] text-ink-muted">
              {formatRelativeTime(confess.created_at)}
            </p>
          </div>

          {confess.is_burn && confess.expires_at ? (
            <BurnCountdown
              expiresAt={confess.expires_at}
              onExpire={handleExpire}
            />
          ) : null}
        </div>

        <p className="mt-4 font-sans text-base leading-relaxed text-ink whitespace-pre-wrap break-words max-w-[65ch]">
          {confess.message}
        </p>

        {expired ? (
          <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium burn-ink">
            <Fire size={16} weight="regular" aria-hidden="true" />
            <span>Pesan ini telah hangus</span>
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-hairline pt-4">
        {showReplyLink ? (
          expired ? (
            <button
              type="button"
              disabled
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-hairline bg-subtle px-4 text-sm font-medium text-ink-muted opacity-60 cursor-not-allowed"
            >
              <ChatCircle size={18} weight="regular" aria-hidden="true" />
              <span>Balas</span>
              <span className="font-mono tabular-nums text-xs">
                ({replyCount})
              </span>
            </button>
          ) : (
            <Link
              href={`/confess/${confess.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-subtle transition-colors"
            >
              <ChatCircle size={18} weight="regular" aria-hidden="true" />
              <span>Balas</span>
              <span className="font-mono tabular-nums text-xs text-ink-muted">
                ({replyCount})
              </span>
            </Link>
          )
        ) : (
          <span className="font-sans text-sm text-ink-muted">
            <span className="font-mono tabular-nums">{replyCount}</span> balasan
          </span>
        )}

        <button
          type="button"
          disabled={expired}
          onClick={handleOpenDownload}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-subtle transition-colors disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-muted"
        >
          <DownloadSimple size={18} weight="regular" aria-hidden="true" />
          <span>Unduh Kartu</span>
        </button>
      </div>

      </article>

      <DownloadCardModal
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
        confess={confess}
        initialReplies={replies}
      />
    </>
  );
}
