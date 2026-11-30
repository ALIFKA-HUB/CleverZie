export function PaperGrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none opacity-[0.04] mix-blend-overlay"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <filter id="cleverzie-paper-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect
          width="100%"
          height="100%"
          filter="url(#cleverzie-paper-grain)"
        />
      </svg>
    </div>
  );
}
