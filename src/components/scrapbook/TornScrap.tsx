export type TornScrapVariant = 'card' | 'strip' | 'corner';

export type TornScrapPaper =
  | 'kraft'
  | 'paper'
  | 'surface'
  | 'lined'
  | 'yellow'
  | 'mint'
  | 'sky'
  | 'burn';

const MASK_VARIANT_CLASSES: Record<TornScrapVariant, string> = {
  card: 'torn-scrap-card',
  strip: 'torn-scrap-strip',
  corner: 'torn-scrap-corner',
};

const PAPER_SURFACE_CLASSES: Record<TornScrapPaper, string> = {
  kraft: 'scrap-kraft',
  paper: 'bg-paper',
  surface: 'bg-surface',
  lined: 'notebook-lined',
  yellow: 'sticky-yellow',
  mint: 'sticky-mint',
  sky: 'sticky-sky',
  burn: 'sticky-burn',
};

interface TornScrapProps {
  variant: TornScrapVariant;
  paper?: TornScrapPaper;
  className?: string;
}

export function TornScrap({
  variant,
  paper = 'kraft',
  className = '',
}: TornScrapProps) {
  return (
    <div
      aria-hidden="true"
      data-scrap-variant={variant}
      data-scrap-paper={paper}
      className={`pointer-events-none select-none motion-reduce:transform-none ${MASK_VARIANT_CLASSES[variant]} ${PAPER_SURFACE_CLASSES[paper]} ${className}`.trim()}
    />
  );
}

interface PhotoCornersProps {
  corners?: 'diagonal' | 'all';
}

export function PhotoCorners({ corners = 'diagonal' }: PhotoCornersProps) {
  return (
    <span
      aria-hidden="true"
      data-photo-corners={corners}
      className="pointer-events-none select-none"
    >
      <span className="photo-corner-tl absolute top-1.5 left-1.5 z-20 h-4 w-4" />
      {corners === 'all' && (
        <span className="photo-corner-tr absolute top-1.5 right-1.5 z-20 h-4 w-4" />
      )}
      {corners === 'all' && (
        <span className="photo-corner-bl absolute bottom-1.5 left-1.5 z-20 h-4 w-4" />
      )}
      <span className="photo-corner-br absolute bottom-1.5 right-1.5 z-20 h-4 w-4" />
    </span>
  );
}
