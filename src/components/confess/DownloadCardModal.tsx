'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DownloadSimple, X } from '@phosphor-icons/react';
import type { PublicConfess, Reply } from '@/types/database';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  CARD_DIMENSIONS,
  toggleSelectedReply,
  type CardRatio,
  type CardTemplateId,
} from '@/lib/export/card-helpers';
import { exportCardToPng } from '@/lib/export/download-card';
import { EditorialCardTemplate } from './templates/EditorialCardTemplate';
import { ReceiptCardTemplate } from './templates/ReceiptCardTemplate';
import { LetterCardTemplate } from './templates/LetterCardTemplate';

interface DownloadCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  confess: PublicConfess;
  initialReplies?: Reply[];
}

const TEMPLATE_OPTIONS: Array<{ id: CardTemplateId; label: string }> = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'receipt', label: 'Struk Belanja' },
  { id: 'letter', label: 'Catatan' },
];

const RATIO_OPTIONS: Array<{ id: CardRatio; label: string }> = [
  { id: '9:16', label: '9:16 Story' },
  { id: '1:1', label: '1:1 Feed' },
];

function renderTemplate(
  templateId: CardTemplateId,
  confess: PublicConfess,
  selectedReplies: Reply[],
  ratio: CardRatio
) {
  switch (templateId) {
    case 'receipt':
      return (
        <ReceiptCardTemplate
          confess={confess}
          selectedReplies={selectedReplies}
          ratio={ratio}
        />
      );
    case 'letter':
      return (
        <LetterCardTemplate
          confess={confess}
          selectedReplies={selectedReplies}
          ratio={ratio}
        />
      );
    case 'editorial':
    default:
      return (
        <EditorialCardTemplate
          confess={confess}
          selectedReplies={selectedReplies}
          ratio={ratio}
        />
      );
  }
}

/**
 * Modal studio for customizing and exporting a confess card as a 1080p PNG.
 */
export function DownloadCardModal({
  isOpen,
  onClose,
  confess,
  initialReplies,
}: DownloadCardModalProps) {
  const [templateId, setTemplateId] = useState<CardTemplateId>('editorial');
  const [ratio, setRatio] = useState<CardRatio>('9:16');
  const [replies, setReplies] = useState<Reply[]>(initialReplies ?? []);
  const [isLoadingReplies, setIsLoadingReplies] = useState(false);
  const [selectedReplyIds, setSelectedReplyIds] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const exportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    if (initialReplies) {
      setReplies(initialReplies);
      setSelectedReplyIds(initialReplies.slice(0, 3).map((item) => item.id));
      return;
    }

    if ((confess.reply_count ?? 0) === 0 || !isSupabaseConfigured()) {
      setReplies([]);
      setSelectedReplyIds([]);
      return;
    }

    let cancelled = false;
    setIsLoadingReplies(true);

    const supabase = createBrowserSupabaseClient();
    supabase
      .from('replies')
      .select('id, confess_id, message, is_op, created_at')
      .eq('confess_id', confess.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        const loaded = (data ?? []) as Reply[];
        setReplies(loaded);
        setSelectedReplyIds(loaded.slice(0, 3).map((item) => item.id));
        setIsLoadingReplies(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, confess.id, confess.reply_count, initialReplies]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isExporting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isExporting, onClose]);

  const selectedReplies = useMemo(() => {
    const selectedSet = new Set(selectedReplyIds);
    return replies.filter((reply) => selectedSet.has(reply.id)).slice(0, 3);
  }, [replies, selectedReplyIds]);

  if (!isOpen) {
    return null;
  }

  const { width, height } = CARD_DIMENSIONS[ratio];
  const previewScale = ratio === '9:16' ? 0.42 : 0.56;
  const previewWidth = Math.round(width * previewScale);
  const previewHeight = Math.round(height * previewScale);

  const handleDownload = async () => {
    if (!exportRef.current) return;
    setErrorMessage(null);
    setIsExporting(true);

    try {
      const slug = confess.id.slice(0, 8);
      const ratioTag = ratio === '9:16' ? 'story' : 'feed';
      await exportCardToPng(
        exportRef.current,
        `cleverzie-confess-${slug}-${templateId}-${ratioTag}.png`
      );
    } catch {
      setErrorMessage('Gagal mengekspor kartu PNG. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-scrim p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-card-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isExporting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-4xl rounded-xl border border-hairline bg-surface p-5 sm:p-6 modal-panel-shadow max-h-[92dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <h2 id="download-card-title" className="font-serif text-2xl text-ink">
              Unduh Kartu Confess
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Pilih template, rasio gambar 1080p, dan hingga 3 balasan untuk disertakan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            aria-label="Tutup modal unduh kartu"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline bg-paper text-ink hover:bg-subtle transition-colors"
          >
            <X size={20} weight="regular" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div>
              <span className="block text-sm font-medium text-ink">
                Template kartu
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TEMPLATE_OPTIONS.map((option) => {
                  const active = templateId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTemplateId(option.id)}
                      className={`h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
                        active
                          ? 'border-ink bg-ink text-surface'
                          : 'border-hairline bg-paper text-ink hover:bg-subtle'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-ink">
                Rasio ekspor
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {RATIO_OPTIONS.map((option) => {
                  const active = ratio === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRatio(option.id)}
                      className={`h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft text-ink'
                          : 'border-hairline bg-paper text-ink hover:bg-subtle'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="block text-sm font-medium text-ink">
                  Sertakan balasan
                </span>
                <span className="tabular-nums text-xs text-ink-muted">
                  {selectedReplyIds.length}/3 dipilih
                </span>
              </div>

              {isLoadingReplies ? (
                <p className="mt-2 rounded-lg border border-hairline bg-paper p-3 text-sm text-ink-muted">
                  Memuat daftar balasan...
                </p>
              ) : replies.length === 0 ? (
                <p className="mt-2 rounded-lg border border-hairline bg-paper p-3 text-sm text-ink-muted">
                  Belum ada balasan untuk disertakan di kartu ini.
                </p>
              ) : (
                <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                  {replies.map((reply) => {
                    const checked = selectedReplyIds.includes(reply.id);
                    const disabled = !checked && selectedReplyIds.length >= 3;
                    return (
                      <li key={reply.id}>
                        <label
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${
                            checked
                              ? 'border-accent bg-accent-soft'
                              : 'border-hairline bg-paper hover:bg-subtle'
                          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() =>
                              setSelectedReplyIds((prev) =>
                                toggleSelectedReply(prev, reply.id)
                              )
                            }
                            className="mt-0.5 h-4 w-4 accent-accent"
                          />
                          <div className="min-w-0 flex-1">
                            {reply.is_op ? (
                              <span className="mr-2 inline-block rounded-sm bg-ink px-1.5 py-0.5 text-[11px] font-medium text-surface">
                                Pengirim asli
                              </span>
                            ) : null}
                            <span className="text-ink break-words">
                              {reply.message}
                            </span>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-lg border burn-border sticky-burn px-3.5 py-2.5 text-sm burn-ink"
              >
                {errorMessage}
              </p>
            ) : null}

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownload}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              <DownloadSimple size={18} weight="regular" aria-hidden="true" />
              <span>{isExporting ? 'Menyiapkan PNG...' : 'Unduh PNG'}</span>
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-lg border border-hairline bg-paper p-4 lg:col-span-6">
            <div
              style={{ width: previewWidth, height: previewHeight }}
              className="overflow-hidden rounded-[4px] border border-hairline polaroid-print"
            >
              <div
                style={{
                  width,
                  height,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                {renderTemplate(templateId, confess, selectedReplies, ratio)}
              </div>
            </div>
            <p className="mt-3 font-mono tabular-nums text-xs text-ink-muted">
              {ratio === '9:16' ? '1080 x 1920 px' : '1080 x 1080 px'}
            </p>
          </div>
        </div>
      </div>

      {/* Offscreen unscaled 1:1 logical canvas target for crisp 2x PNG capture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0"
      >
        <div ref={exportRef}>
          {renderTemplate(templateId, confess, selectedReplies, ratio)}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
}
