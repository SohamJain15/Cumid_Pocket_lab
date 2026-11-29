// Copies the original cover artwork from assets/cover into public/covers using
// URL-safe slugs. The originals are never modified. Run: npm run prepare-covers
import { readdirSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const SRC = 'assets/cover';
const OUT = 'public/covers';
mkdirSync(OUT, { recursive: true });

export const slugify = (file) =>
  basename(file, extname(file))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

for (const file of readdirSync(SRC)) {
  if (!/\.(webp|png|jpe?g)$/i.test(file)) continue;
  const out = `${slugify(file)}${extname(file).toLowerCase()}`;
  copyFileSync(join(SRC, file), join(OUT, out));
  console.log(`${file}  ->  public/covers/${out}`);
}
