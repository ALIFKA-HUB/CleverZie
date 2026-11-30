'use client';

import { useMemo, useState } from 'react';
import { MagnifyingGlass, NotePencil } from '@phosphor-icons/react';
import type { PublicConfess } from '@/types/database';
import { ConfessCard } from './ConfessCard';
import { CreateConfessModal } from './CreateConfessModal';

type ConfessFilter = 'all' | 'burn' | 'popular';

interface ConfessWallClientProps {
  initialConfesses: PublicConfess[];
  isConfessOpen: boolean;
  defaultOpenCompose?: boolean;
}

const FILTER_TABS: Array<{ id: ConfessFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'burn', label: 'Mau Hangus' },
  { id: 'popular', label: 'Paling Ramai' },
];

/**
 * Interactive Confess Wall client wrapper with search, filter tabs, and creation modal.
 */
export function ConfessWallClient({
  initialConfesses,
  isConfessOpen,
  defaultOpenCompose = false,
}: ConfessWallClientProps) {
  const [confesses, setConfesses] = useState<PublicConfess[]>(initialConfesses);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ConfessFilter>('all');
  const [isModalOpen, setIsModalOpen] = useState(
    Boolean(defaultOpenCompose && isConfessOpen)
  );

  const visibleConfesses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = confesses.filter((item) => {
      if (activeFilter === 'burn' && !item.is_burn) {
        return false;
      }
      if (!query) return true;
      return (
        item.to_name.toLowerCase().includes(query) ||
        item.message.toLowerCase().includes(query)
      );
    });

    if (activeFilter === 'popular') {
      return [...filtered].sort((a, b) => {
        const diff = (b.reply_count ?? 0) - (a.reply_count ?? 0);
        if (diff !== 0) return diff;
        return Date.parse(b.created_at) - Date.parse(a.created_at);
      });
    }

    return filtered;
  }, [confesses, searchQuery, activeFilter]);

  return (
    <div className="space-y-6">
      {!isConfessOpen ? (
        <div
          role="status"
          className="rounded-[4px] border border-accent/35 bg-accent-soft px-4 py-3.5 text-sm text-ink"
        >
          Pengiriman confess sedang ditutup sementara oleh admin. Kamu tetap bisa membaca pesan yang masih aktif di bawah ini.
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border-y border-hairline py-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end flex-1">
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="confess-search"
              className="block text-sm font-medium text-ink mb-1.5"
            >
              Cari nama tujuan
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={18}
                weight="regular"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                id="confess-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari nama tujuan..."
                className="h-11 w-full rounded-lg border border-hairline bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-muted/70"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter pesan confess"
            className="flex flex-wrap items-center gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`h-11 rounded-lg border px-4 text-sm font-medium transition-colors ${
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-hairline bg-surface text-ink hover:bg-subtle'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={!isConfessOpen}
          onClick={() => setIsModalOpen(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <NotePencil size={18} weight="regular" aria-hidden="true" />
          <span>Tulis Confess</span>
        </button>
      </div>

      {visibleConfesses.length === 0 ? (
        <div className="rounded-[4px] border border-hairline bg-surface p-8 text-center">
          <p className="font-serif text-xl text-ink">
            Belum ada pesan confess yang sesuai.
          </p>
          <p className="mt-1.5 text-sm text-ink-muted">
            {searchQuery
              ? 'Coba hapus kata kunci pencarian atau pilih tab filter lain.'
              : 'Jadilah yang pertama meninggalkan pesan anonim untuk teman sekelas.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleConfesses.map((confess, idx) => (
            <ConfessCard key={confess.id} confess={confess} index={idx} />
          ))}
        </div>
      )}

      <CreateConfessModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={(created) => {
          setConfesses((prev) => [created, ...prev]);
        }}
      />
    </div>
  );
}
