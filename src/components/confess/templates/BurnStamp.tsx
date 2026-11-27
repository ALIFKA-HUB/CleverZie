import { formatBurnStampTime } from '@/lib/export/card-helpers';

interface BurnStampProps {
  compact?: boolean;
}

/**
 * Angled archival stamp shown on exported cards for Burn After Reading confesses.
 */
export function BurnStamp({ compact = false }: BurnStampProps) {
  return (
    <div
      className={`pointer-events-none select-none border-[3px] border-double border-accent bg-surface/90 text-accent font-mono text-center -rotate-10 ${
        compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
      }`}
    >
      <p className="font-medium leading-tight">[ DISIMPAN SEBELUM HANGUS ]</p>
      <p className="mt-0.5 tabular-nums leading-tight">
        {formatBurnStampTime()}
      </p>
    </div>
  );
}
