import { drawPage, ensureCanvasFonts, type PageState } from '@/lib/pageArt';

/** Export size: twice the texture resolution, crisp enough to print or share. */
const EXPORT_PX = 2048;

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);

/**
 * Renders the first page (name, doodle, stamp) with the same drawing code as the
 * 3D texture and saves it as a PNG. Resolves once the download has started.
 */
export async function downloadPage(page: PageState): Promise<void> {
  await ensureCanvasFonts();
  const c = document.createElement('canvas');
  c.width = c.height = EXPORT_PX;
  drawPage(c.getContext('2d')!, { ...page, placeholder: false, hideStamp: false }, EXPORT_PX);
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the image');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cumid-first-page${page.dedicationName.trim() ? `-${slug(page.dedicationName)}` : ''}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // give the browser a moment to start the download before freeing the blob
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
