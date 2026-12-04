'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChatText,
  Fire,
  MagnifyingGlass,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  deleteConfess,
  deleteReply,
  toggleConfessOpen,
} from '@/actions/confess-admin';
import type { PublicConfess, Reply } from '@/types/database';

export interface ConfessWithReplies extends PublicConfess {
  replies: Reply[];
}

const WIB_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

function formatWib(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return WIB_FORMATTER.format(parsed);
}

interface ConfessModeratorProps {
  confesses: ConfessWithReplies[];
  initialConfessOpen: boolean;
}

export function ConfessModerator({
  confesses,
  initialConfessOpen,
}: ConfessModeratorProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(initialConfessOpen);
  const [toggling, setToggling] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'burn'>('all');
  const [confirmConfessId, setConfirmConfessId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsOpen(initialConfessOpen);
  }, [initialConfessOpen]);

  const filteredConfesses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return confesses.filter((item) => {
      if (filterMode === 'burn' && !item.is_burn) return false;
      if (!q) return true;
      return (
        item.to_name.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [confesses, searchQuery, filterMode]);

  async function handleToggleOpen(nextOpen: boolean) {
    setToggling(true);
    setError(null);
    try {
      const result = await toggleConfessOpen(nextOpen);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setIsOpen(nextOpen);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengubah status pengiriman confess.'
      );
    } finally {
      setToggling(false);
    }
  }

  async function handleDeleteConfess(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const result = await deleteConfess(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setConfirmConfessId(null);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus confess.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteReply(replyId: string) {
    setBusyId(replyId);
    setError(null);
    try {
      const result = await deleteReply(replyId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus balasan.'
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1F1C1A]">
            Moderasi Confess
          </h1>
          <p className="mt-1 text-sm text-[#5C554F]">
            Total pesan:{' '}
            <span className="font-mono font-medium tabular-nums text-[#1F1C1A]">
              {confesses.length}
            </span>
          </p>
        </div>

        <button
          type="button"
          disabled={toggling}
          onClick={() => void handleToggleOpen(!isOpen)}
          className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors disabled:opacity-60 ${
            isOpen
              ? 'border-[#E5E2DC] bg-[#FFFFFF] text-[#1F1C1A] hover:bg-[#F8F7F5]'
              : 'border-[#B83822] bg-[#FDF3F1] text-[#B83822]'
          }`}
        >
          <span>
            Status Confess:{' '}
            <strong>{isOpen ? 'Terbuka' : 'Ditutup'}</strong>
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <MagnifyingGlass
            size={18}
            weight="regular"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#5C554F]"
          />
          <input
            type="search"
            aria-label="Cari confess"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama tujuan atau isi pesan..."
            className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] pr-3 pl-9 text-sm text-[#1F1C1A]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`h-9 cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors ${
              filterMode === 'all'
                ? 'bg-[#B83822] text-[#FAF7F2]'
                : 'border border-[#E5E2DC] bg-[#FFFFFF] text-[#1F1C1A]'
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('burn')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
              filterMode === 'burn'
                ? 'bg-[#B83822] text-[#FAF7F2]'
                : 'border border-[#E5E2DC] bg-[#FFFFFF] text-[#1F1C1A]'
            }`}
          >
            <Fire size={14} weight="regular" />
            <span>Mode Burn</span>
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-4 py-3 text-sm text-[#B83822]"
        >
          <WarningCircle size={18} weight="regular" className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {filteredConfesses.length === 0 ? (
        <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] px-6 py-12 text-center text-sm text-[#5C554F]">
          Tidak ada pesan confess yang ditemukan.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredConfesses.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="whitespace-pre-wrap break-words text-base font-semibold text-[#1F1C1A]">
                      Untuk: {item.to_name}
                    </h2>
                    {item.is_burn ? (
                      <span className="inline-flex items-center gap-1 rounded bg-[#FDF3F1] px-2 py-0.5 text-xs font-medium text-[#B83822]">
                        <Fire size={13} weight="regular" />
                        <span>Burn</span>
                      </span>
                    ) : null}
                    {item.is_burn && item.expires_at ? (
                      <span className="inline-flex items-center rounded bg-[#FDF3F1] px-2 py-0.5 text-xs font-medium text-[#B83822]">
                        {Date.parse(item.expires_at) <= Date.now()
                          ? 'Sudah hangus'
                          : `Hangus ${formatWib(item.expires_at)}`}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-mono text-xs tabular-nums text-[#5C554F]">
                    {formatWib(item.created_at)}
                  </p>
                </div>

                {confirmConfessId === item.id ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDeleteConfess(item.id)}
                      className="h-8 cursor-pointer rounded-lg bg-[#B83822] px-3 text-xs font-medium text-[#FAF7F2] hover:bg-[#992B18]"
                    >
                      {busyId === item.id ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmConfessId(null)}
                      className="h-8 cursor-pointer rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A]"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmConfessId(item.id)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 self-start rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
                  >
                    <Trash size={14} weight="regular" />
                    <span>Hapus Confess</span>
                  </button>
                )}
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1F1C1A]">
                {item.message}
              </p>

              {item.replies.length > 0 ? (
                <div className="mt-4 space-y-2 border-t border-[#E5E2DC] pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#5C554F]">
                    <ChatText size={14} weight="regular" />
                    <span>
                      Balasan (
                      <span className="font-mono tabular-nums">
                        {item.replies.length}
                      </span>
                      )
                    </span>
                  </p>

                  <ul className="space-y-2">
                    {item.replies.map((reply) => (
                      <li
                        key={reply.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[#E5E2DC] bg-[#F8F7F5] px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {reply.is_op ? (
                              <span className="rounded bg-[#1F1C1A] px-1.5 py-0.5 text-[11px] font-medium text-[#FAF7F2]">
                                Pengirim asli
                              </span>
                            ) : null}
                            <span className="font-mono text-[11px] tabular-nums text-[#5C554F]">
                              {formatWib(reply.created_at)}
                            </span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#1F1C1A]">
                            {reply.message}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === reply.id}
                          onClick={() => void handleDeleteReply(reply.id)}
                          aria-label="Hapus balasan"
                          className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded border border-[#E5E2DC] bg-[#FFFFFF] px-2 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1] disabled:opacity-60"
                        >
                          <Trash size={13} weight="regular" />
                          <span>Hapus</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
