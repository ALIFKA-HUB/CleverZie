import {
  BracketsCurly,
  Camera,
  Code,
  EnvelopeOpen,
  FilmStrip,
  FloppyDisk,
  GitBranch,
  Keyboard,
  Laptop,
  Paperclip,
  TerminalWindow,
  Ticket,
} from '@phosphor-icons/react/dist/ssr';

export type PaperImprintMotif =
  | 'hero-code-camera'
  | 'students-git-keys'
  | 'gallery-film-floppy'
  | 'confess-post-terminal'
  | 'ledger-coffee-laptop'
  | 'header-siswa'
  | 'header-galeri'
  | 'header-confess';

interface PaperImprintProps {
  motif: PaperImprintMotif;
  className?: string;
}

export function PaperImprint({ motif, className = '' }: PaperImprintProps) {
  const baseClass = `pointer-events-none select-none motion-reduce:transform-none ${className}`.trim();

  if (motif === 'hero-code-camera') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`absolute inset-0 overflow-hidden ${baseClass}`}
      >
        <div className="hidden sm:block absolute top-6 right-8 imprint-ink rotate-12">
          <Camera size={84} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-8 left-6 imprint-accent -rotate-12">
          <BracketsCurly size={72} weight="thin" aria-hidden="true" />
        </div>
        <span className="hidden lg:block absolute top-10 left-8 h-5 w-5 border-t border-l border-ink/15" />
        <span className="hidden lg:block absolute bottom-10 right-10 h-5 w-5 border-b border-r border-ink/15" />
      </div>
    );
  }

  if (motif === 'students-git-keys') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`absolute inset-0 overflow-hidden ${baseClass}`}
      >
        <div className="hidden sm:block absolute top-10 right-10 imprint-accent rotate-12">
          <GitBranch size={78} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-10 left-10 imprint-ink -rotate-6">
          <Keyboard size={76} weight="thin" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (motif === 'gallery-film-floppy') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`absolute inset-0 overflow-hidden ${baseClass}`}
      >
        <div className="hidden sm:block absolute top-8 right-10 imprint-kraft -rotate-12">
          <FilmStrip size={86} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-10 left-8 imprint-kraft rotate-6">
          <FloppyDisk size={74} weight="thin" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (motif === 'confess-post-terminal') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`absolute inset-0 overflow-hidden ${baseClass}`}
      >
        <div className="hidden sm:block absolute top-10 right-12 imprint-ink -rotate-12">
          <EnvelopeOpen size={82} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-12 left-8 imprint-accent rotate-6">
          <TerminalWindow size={72} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden lg:flex absolute top-28 right-44 h-20 w-20 flex-col items-center justify-center rubber-stamp-ring imprint-burn -rotate-12">
          <span className="font-hand text-sm leading-none">XII PPLG</span>
          <span className="font-hand text-base leading-none mt-0.5">&apos;27</span>
        </div>
      </div>
    );
  }

  if (motif === 'ledger-coffee-laptop') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`absolute inset-0 overflow-hidden ${baseClass}`}
      >
        <div className="coffee-ring-imprint absolute -bottom-6 -left-4 sm:bottom-3 sm:left-6 h-24 w-24 sm:h-32 sm:w-32 -rotate-6" />
        <div className="hidden sm:block absolute bottom-5 right-10 imprint-ink rotate-6">
          <Laptop size={74} weight="thin" aria-hidden="true" />
        </div>
        <div className="hidden md:flex absolute top-10 right-16 h-20 w-20 flex-col items-center justify-center rubber-stamp-ring imprint-accent -rotate-6">
          <span className="font-hand text-sm leading-none">Cleverzie</span>
          <span className="font-hand text-sm leading-none mt-0.5">RPL 1</span>
        </div>
      </div>
    );
  }

  if (motif === 'header-siswa') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`hidden sm:flex items-center gap-2 ${baseClass}`}
      >
        <Keyboard size={62} weight="thin" className="imprint-ink -rotate-6" aria-hidden="true" />
        <Paperclip size={34} weight="light" className="imprint-accent rotate-12" aria-hidden="true" />
      </div>
    );
  }

  if (motif === 'header-galeri') {
    return (
      <div
        aria-hidden="true"
        data-imprint-motif={motif}
        className={`hidden sm:flex items-center gap-2 ${baseClass}`}
      >
        <FilmStrip size={64} weight="thin" className="imprint-kraft rotate-6" aria-hidden="true" />
        <Ticket size={42} weight="thin" className="imprint-accent -rotate-12" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-imprint-motif={motif}
      className={`hidden sm:flex items-center gap-2 ${baseClass}`}
    >
      <EnvelopeOpen size={62} weight="thin" className="imprint-ink -rotate-6" aria-hidden="true" />
      <Code size={40} weight="light" className="imprint-burn rotate-12" aria-hidden="true" />
    </div>
  );
}
