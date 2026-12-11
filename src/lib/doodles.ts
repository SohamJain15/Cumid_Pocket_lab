import { PEN_SIZES } from '@/data/stamps';
import type { DoodleStroke } from '@/types';

/**
 * Ready-made hand-drawn doodles for "Surprise doodle". Each shape is a list of
 * strokes in a unit box (0..1), jittered and placed on the empty, dotted part of
 * the page so it never lands on the name. Also gives keyboard and touchpad
 * users a way to doodle without drawing.
 */
type Shape = { name: string; strokes: (t: number) => [number, number][][] };

const circle = (cx: number, cy: number, r: number, from = 0, to = Math.PI * 2, steps = 28): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

const SHAPES: Shape[] = [
  {
    name: 'heart',
    strokes: () => [
      Array.from({ length: 40 }, (_, i) => {
        const t = (i / 39) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return [0.5 + x / 36, 0.48 - y / 36] as [number, number];
      }),
    ],
  },
  {
    name: 'star',
    strokes: () => [
      Array.from({ length: 11 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI * 4) / 5;
        return [0.5 + Math.cos(a) * 0.45, 0.52 + Math.sin(a) * 0.45] as [number, number];
      }),
    ],
  },
  {
    name: 'sun',
    strokes: () => [
      circle(0.5, 0.5, 0.2),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return [
          [0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3],
          [0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46],
        ] as [number, number][];
      }),
    ],
  },
  {
    name: 'smiley',
    strokes: () => [
      circle(0.5, 0.5, 0.42),
      [[0.36, 0.38], [0.36, 0.44]],
      [[0.64, 0.38], [0.64, 0.44]],
      circle(0.5, 0.52, 0.22, 0.2 * Math.PI, 0.8 * Math.PI, 14),
    ],
  },
  {
    name: 'flower',
    strokes: () => [
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return circle(0.5 + Math.cos(a) * 0.17, 0.42 + Math.sin(a) * 0.17, 0.12, 0, Math.PI * 2, 16);
      }),
      circle(0.5, 0.42, 0.06, 0, Math.PI * 2, 10),
      [[0.5, 0.6], [0.48, 0.75], [0.5, 0.95]],
      [[0.49, 0.8], [0.36, 0.72], [0.3, 0.76], [0.49, 0.82]],
    ],
  },
  {
    name: 'squiggle',
    strokes: () => [Array.from({ length: 48 }, (_, i) => [0.05 + (i / 47) * 0.9, 0.5 + Math.sin(i * 0.55) * 0.12] as [number, number])],
  },
  {
    name: 'cloud',
    strokes: () => [
      [
        ...circle(0.3, 0.58, 0.14, Math.PI * 0.5, Math.PI * 1.5, 10),
        ...circle(0.45, 0.42, 0.17, Math.PI, Math.PI * 1.9, 10),
        ...circle(0.66, 0.46, 0.15, Math.PI * 1.2, Math.PI * 2.1, 10),
        ...circle(0.74, 0.62, 0.1, Math.PI * 1.5, Math.PI * 2.5, 8),
        [0.3, 0.72] as [number, number],
      ],
    ],
  },
];

export function surpriseDoodle(inkId: string, avoid: string | null = null): { name: string; strokes: DoodleStroke[] } {
  const pool = SHAPES.filter((s) => s.name !== avoid);
  const shape = pool[Math.floor(Math.random() * pool.length)]!;
  // placed in the dotted area below the "started on" line, never on the name
  const size = 0.18 + Math.random() * 0.1;
  const x0 = 0.08 + Math.random() * (0.84 - size);
  const y0 = 0.52 + Math.random() * (0.42 - size);
  const rot = (Math.random() - 0.5) * 0.4;
  const jitter = () => (Math.random() - 0.5) * 0.012;
  const strokes = shape.strokes(0).map((line) => {
    const pts: number[] = [];
    for (const [ux, uy] of line) {
      const dx = ux - 0.5;
      const dy = uy - 0.5;
      const rx = dx * Math.cos(rot) - dy * Math.sin(rot) + 0.5;
      const ry = dx * Math.sin(rot) + dy * Math.cos(rot) + 0.5;
      pts.push(x0 + (rx + jitter()) * size, y0 + (ry + jitter()) * size);
    }
    return { inkId, size: PEN_SIZES.fine * 1.15, erase: false, pts };
  });
  return { name: shape.name, strokes };
}
