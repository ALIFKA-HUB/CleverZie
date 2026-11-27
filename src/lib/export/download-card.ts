import { toPng } from 'html-to-image';

/**
 * Exports a fixed-size DOM card node to a 2x PNG download after warming up
 * browser font buffers (Safari iOS compatibility).
 */
export async function exportCardToPng(
  element: HTMLElement,
  filename: string
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const options = {
    pixelRatio: 2,
    cacheBust: true,
  };

  // Warm-up render so Safari buffers custom fonts into the SVG foreignObject canvas.
  await toPng(element, options);

  const dataUrl = await toPng(element, options);
  const safeFilename = filename.endsWith('.png')
    ? filename
    : `${filename}.png`;

  const anchor = document.createElement('a');
  anchor.download = safeFilename;
  anchor.href = dataUrl;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
