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
          <Camera size={84} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-6 left-8 imprint-accent -rotate-12">
          <BracketsCurly size={74} weight="light" aria-hidden="true" />
        </div>
        <span className="hidden lg:block absolute top-8 left-8 h-6 w-6 border-t-2 border-l-2 border-ink/20" />
        <span className="hidden lg:block absolute bottom-8 right-10 h-6 w-6 border-b-2 border-r-2 border-ink/20" />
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
          <GitBranch size={80} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-10 left-10 imprint-ink -rotate-6">
          <Keyboard size={78} weight="light" aria-hidden="true" />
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
          <FilmStrip size={88} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-10 left-8 imprint-kraft rotate-6">
          <FloppyDisk size={76} weight="light" aria-hidden="true" />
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
          <EnvelopeOpen size={82} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden md:block absolute bottom-10 left-8 imprint-accent rotate-6">
          <TerminalWindow size={74} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden lg:flex absolute top-24 right-48 h-24 w-24 flex-col items-center justify-center rubber-stamp-ring imprint-burn -rotate-12">
          <span className="font-hand text-base leading-none">XII PPLG</span>
          <span className="font-hand text-lg leading-none mt-0.5">&apos;27</span>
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
        <div className="hidden md:block coffee-ring-imprint absolute bottom-6 left-[34%] h-28 w-28 -rotate-6" />
        <div className="hidden lg:block absolute top-7 left-[40%] imprint-ink -rotate-6">
          <Laptop size={72} weight="light" aria-hidden="true" />
        </div>
        <div className="hidden md:flex absolute bottom-4 right-8 h-24 w-24 flex-col items-center justify-center rubber-stamp-ring imprint-accent -rotate-6">
          <span className="font-hand text-base leading-none">Cleverzie</span>
          <span className="font-hand text-base leading-none mt-0.5">RPL 1</span>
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
        <Keyboard size={64} weight="light" className="imprint-ink -rotate-6" aria-hidden="true" />
        <Paperclip size={36} weight="regular" className="imprint-accent rotate-12" aria-hidden="true" />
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
        <FilmStrip size={66} weight="light" className="imprint-kraft rotate-6" aria-hidden="true" />
        <Ticket size={44} weight="light" className="imprint-accent -rotate-12" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-imprint-motif={motif}
      className={`hidden sm:flex items-center gap-2 ${baseClass}`}
    >
      <EnvelopeOpen size={64} weight="light" className="imprint-ink -rotate-6" aria-hidden="true" />
      <Code size={42} weight="regular" className="imprint-burn rotate-12" aria-hidden="true" />
    </div>
  );
}
