import * as THREE from 'three';
import { COVERS } from '@/data/covers';

/**
 * Cover texture cache. Textures are loaded on demand (not all 13 up front —
 * 13 × 1200² RGBA + mips would cost ~100 MB of GPU memory on phones) and the
 * least-recently-used ones beyond MAX are disposed.
 */
const MAX = 5;
const cache = new Map<string, Promise<THREE.Texture>>();
const loader = new THREE.TextureLoader();
let maxAniso = 8;

export const setMaxAnisotropy = (n: number) => {
  maxAniso = Math.min(8, n);
};

export function loadCoverTexture(id: string): Promise<THREE.Texture> {
  const hit = cache.get(id);
  if (hit) {
    cache.delete(id);
    cache.set(id, hit); // bump LRU
    return hit;
  }
  const cover = COVERS.find((c) => c.id === id) ?? COVERS[0]!;
  const p = loader.loadAsync(cover.src).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  });
  cache.set(id, p);
  while (cache.size > MAX) {
    const oldest = cache.keys().next().value as string;
    cache.get(oldest)?.then((t) => t.dispose());
    cache.delete(oldest);
  }
  return p;
}
