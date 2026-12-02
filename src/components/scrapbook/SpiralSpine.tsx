import type { ReactNode } from 'react';

interface SpiralSpineProps {
  children: ReactNode;
}

const SPIRAL_RING_SLOTS = Array.from({ length: 18 }, (_, index) => index);

export function SpiralSpine({ children }: SpiralSpineProps) {
  return (
    <div className="scrapbook-desk xl:py-6 xl:px-6">
      <div className="max-w-[1440px] mx-auto flex items-stretch">
        <div
          aria-hidden="true"
          className="hidden xl:flex w-12 shrink-0 flex-col justify-between py-12 spiral-rail xl:rounded-l-md"
        >
          {SPIRAL_RING_SLOTS.map((slot) => (
            <div
              key={slot}
              className="relative flex items-center justify-center h-6"
            >
              <span className="spiral-hole" />
              <span className="spiral-ring absolute -left-2" />
            </div>
          ))}
        </div>

        <div className="min-w-0 flex-1 scrapbook-paper xl:border-y xl:border-r xl:border-hairline xl:rounded-r-md xl:notebook-page-edge overflow-x-clip">
          {children}
        </div>
      </div>
    </div>
  );
}
