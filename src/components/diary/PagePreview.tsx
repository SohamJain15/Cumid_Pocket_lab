import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawPage, ensureCanvasFonts, PAGE_PX, type PageState } from '@/lib/pageArt';

interface Props extends PageState {
  className?: string;
  label?: string;
}

/** Flat 2D render of the first page — same drawing code as the 3D texture. */
export const PagePreview = forwardRef<HTMLCanvasElement, Props>(function PagePreview(
  { className = '', label = 'Preview of the diary’s first page', ...page },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(ref, () => canvas.current!);

  useEffect(() => {
    let alive = true;
    const paint = () => {
      const c = canvas.current;
      if (!alive || !c) return;
      drawPage(c.getContext('2d')!, page, c.width);
    };
    paint();
    ensureCanvasFonts().then(paint);
    return () => {
      alive = false;
    };
  }, [page.dedicationName, page.handwriting, page.impression, page.placeholder, page.hideStamp, page.doodle]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvas} width={PAGE_PX * 0.75} height={PAGE_PX * 0.75} role="img" aria-label={label} className={className} />;
});
