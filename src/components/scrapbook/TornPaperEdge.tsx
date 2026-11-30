interface TornPaperEdgeProps {
  position: 'top' | 'bottom';
  fillClass: string;
  className?: string;
}

export function TornPaperEdge({
  position,
  fillClass,
  className = '',
}: TornPaperEdgeProps) {
  const maskClass = position === 'top' ? 'torn-edge-top' : 'torn-edge-bottom';

  return (
    <div
      aria-hidden="true"
      className={`w-full pointer-events-none select-none ${maskClass} ${fillClass} ${className}`.trim()}
    />
  );
}
