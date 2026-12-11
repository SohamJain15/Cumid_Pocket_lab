import { DIARY, HOLE_FROM_TOP, loopXs } from '@/lib/diaryDims';
import { getHandwriting, getInk, getPenInk, getStamp, HANDWRITINGS } from '@/data/stamps';
import type { DoodleStroke, HandwritingId, StampDesign, StampImpression } from '@/types';

/**
 * Pure 2D canvas drawing for the diary's first page. Used by BOTH the 3D page
 * texture (CanvasTexture) and the flat 2D previews, so they can never disagree.
 */

export interface PageState {
  dedicationName: string;
  handwriting: HandwritingId;
  impression: StampImpression | null;
  /** Show a faint "your name" hint when empty (2D preview only) */
  placeholder?: boolean;
  /** Skip the stamp (used while the stamp press animation is still playing) */
  hideStamp?: boolean;
  /** Freehand doodle strokes, drawn over the name and under the stamp */
  doodle?: DoodleStroke[];
}

export const PAGE_PX = 1024;

/** Page layout, in PAGE_PX units */
const LABEL_Y = 226;
const DATE_Y = 470;
const NAME_LEFT = 92;
const LINE_Y = 392;
const NAME_TILT = 0.035;
/** Stamps never cover the header (label, name, date line) or leave the page */
const STAMP_TOP = (DATE_Y + 18) / PAGE_PX;
const STAMP_MARGIN = 14 / PAGE_PX;

const PAPER = '#FBF8F1';
const DOT = 'rgba(92, 78, 110, 0.5)';
const INK = '#302A35';

// ---------- utils ----------
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, maxW: number) {
  let px = start;
  ctx.font = font(px);
  while (ctx.measureText(text).width > maxW && px > 8) {
    px -= 2;
    ctx.font = font(px);
  }
  return px;
}

/**
 * Largest font size (stepping down from `start`) whose actual ink fits the box.
 * `tilt` is the rotation the text will be drawn at: the far end rises by w·sin(tilt).
 */
function fitInk(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (px: number) => string,
  start: number,
  box: { maxW: number; maxAscent: number; maxDescent: number },
  tilt = 0,
) {
  let px = start;
  for (;;) {
    ctx.font = font(px);
    const m = ctx.measureText(text);
    const left = Math.max(0, m.actualBoundingBoxLeft);
    const w = left + m.actualBoundingBoxRight;
    const rise = w * Math.sin(tilt);
    const fits = w <= box.maxW && m.actualBoundingBoxAscent + rise <= box.maxAscent && m.actualBoundingBoxDescent <= box.maxDescent;
    if (fits || px <= 12) return { px, left };
    px -= 2;
  }
}

let fontsReady: Promise<void> | null = null;
/** Flips to true once the canvas fonts are in, so cached layers get redrawn with them. */
let fontsDone = false;
/** Resolves once the canvas fonts are usable (handwriting + stamp face). */
export function ensureCanvasFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return Promise.resolve();
  if (!fontsReady) {
    const faces = [
      ...HANDWRITINGS.map((h) => `48px "${h.family}"`),
      '700 48px "Bricolage Grotesque"',
      '800 48px "Bricolage Grotesque"',
      '500 48px "Instrument Sans"',
    ];
    fontsReady = Promise.all(faces.map((f) => document.fonts.load(f).catch(() => []))).then(() => {
      fontsDone = true;
    });
  }
  return fontsReady;
}

// ---------- page ----------
/**
 * The printed part of the page (paper, grain, dots, holes, "belongs to" plate)
 * never changes, so it is drawn once per size and reused. Live doodling redraws
 * the page every frame, and this keeps each redraw to a few drawImage calls.
 */
const backgrounds = new Map<string, HTMLCanvasElement>();
function pageBackground(px: number): HTMLCanvasElement {
  const key = `${px}:${fontsDone ? 1 : 0}`;
  const hit = backgrounds.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d')!;
  const k = px / PAGE_PX;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const W = PAGE_PX;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, W);

  // fibre grain (deterministic)
  const rnd = mulberry32(7);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(120,100,80,0.035)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2.4, 1 + rnd() * 1.2);
  }

  // dot grid
  const pitch = 38;
  const top = HOLE_FROM_TOP * W * 2.1;
  ctx.fillStyle = DOT;
  for (let y = top; y < W - 26; y += pitch) {
    for (let x = 34; x < W - 20; x += pitch) {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // punched holes (aligned with the 3D wire loops)
  const holeY = HOLE_FROM_TOP * W;
  for (const lx of loopXs()) {
    const hx = (lx / DIARY.size + 0.5) * W;
    ctx.fillStyle = '#D9D1C6';
    ctx.beginPath();
    ctx.ellipse(hx, holeY + 1.5, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4A4350';
    ctx.beginPath();
    ctx.ellipse(hx, holeY, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // "belongs to" plate
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 34px "Instrument Sans", system-ui, sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('THIS DIARY BELONGS TO', NAME_LEFT, LABEL_Y);
  ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;

  // writing line, slightly hand-ruled
  ctx.strokeStyle = 'rgba(48,42,53,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(NAME_LEFT, LINE_Y);
  ctx.bezierCurveTo(W * 0.4, LINE_Y + 2, W * 0.66, LINE_Y - 2, W - NAME_LEFT, LINE_Y + 1);
  ctx.stroke();

  // tiny date line
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = INK;
  ctx.font = '500 24px "Instrument Sans", system-ui, sans-serif';
  ctx.fillText('started on  ____ / ____ / ________', NAME_LEFT, DATE_Y);
  ctx.globalAlpha = 1;

  if (backgrounds.size > 6) backgrounds.clear();
  backgrounds.set(key, c);
  return c;
}

export function drawPage(ctx: CanvasRenderingContext2D, s: PageState, px = PAGE_PX) {
  const k = px / PAGE_PX;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(pageBackground(px), 0, 0);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const W = PAGE_PX;

  const hw = getHandwriting(s.handwriting);
  const name = s.dedicationName.trim();
  if (name || s.placeholder) {
    const text = name || 'your name';
    const family = `"${hw.family}", cursive`;
    const baseline = LINE_Y - 18;
    // The name must stay between the label above and the date line below, and
    // inside the side margins. Script faces have loops and swashes that reach
    // well past their advance width, so fit against the real ink bounds.
    const box = {
      maxW: W - NAME_LEFT * 2 - 20,
      maxAscent: baseline - (LABEL_Y + 22),
      maxDescent: DATE_Y - 30 - baseline,
    };
    const fit = fitInk(ctx, text, (p) => `${p}px ${family}`, Math.round(185 * hw.scale), box, NAME_TILT);
    ctx.fillStyle = name ? '#2B2A5E' : 'rgba(48,42,53,0.2)';
    ctx.save();
    ctx.translate(NAME_LEFT + 10 + fit.left, baseline);
    ctx.rotate(-NAME_TILT);
    ctx.font = `${fit.px}px ${family}`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  if (s.doodle?.length) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(doodleLayer(s.doodle, px), 0, 0);
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }

  if (s.impression && !s.hideStamp) {
    drawImpression(ctx, s.impression, W);
  }
  ctx.restore();
}

// ---------- doodle ----------
/**
 * Strokes are painted on their own transparent layer, so the eraser
 * (destination-out) removes doodle ink without punching through the paper.
 */
const layers = new Map<number, HTMLCanvasElement>();
function doodleLayer(strokes: DoodleStroke[], px: number): HTMLCanvasElement {
  let c = layers.get(px);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = px;
    layers.set(px, c);
  }
  const ctx = c.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, px, px);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const st of strokes) {
    ctx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
    const colour = st.erase ? '#000' : getPenInk(st.inkId).hex;
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.globalAlpha = st.erase ? 1 : 0.94;
    traceStroke(ctx, st.pts, st.size * px, px);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  return c;
}

/** Smooth freehand line: quadratic curves through the midpoints of the samples. */
function traceStroke(ctx: CanvasRenderingContext2D, pts: number[], width: number, px: number) {
  const n = pts.length / 2;
  if (n === 0) return;
  const X = (i: number) => pts[i * 2]! * px;
  const Y = (i: number) => pts[i * 2 + 1]! * px;
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(X(0), Y(0), width / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(0));
  for (let i = 1; i < n - 1; i++) {
    ctx.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
  }
  ctx.lineTo(X(n - 1), Y(n - 1));
  ctx.stroke();
}

const STAMP_SIZE = 0.4;

/** Stamp face height as a fraction of its width */
const stampAspect = (d: StampDesign) => (d.shape === 'rect' ? 0.5 : d.shape === 'oval' ? 0.62 : 1);

/**
 * Moves a stamp centre (0..1 page units) so the whole rotated stamp lands on the
 * dotted part of the page, inside the paper edge. Used when pressing (so the
 * press animation lands where the ink goes) and again when drawing.
 */
export function clampStamp(stampId: string, x: number, y: number, rot: number) {
  const d = getStamp(stampId);
  const hw = STAMP_SIZE / 2;
  const hh = (STAMP_SIZE * stampAspect(d)) / 2;
  const c = Math.abs(Math.cos(rot));
  const sn = Math.abs(Math.sin(rot));
  const ex = hw * c + hh * sn + STAMP_MARGIN;
  const ey = hw * sn + hh * c + STAMP_MARGIN;
  const clampTo = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  return { x: clampTo(x, ex, 1 - ex), y: clampTo(y, STAMP_TOP + ey - STAMP_MARGIN, 1 - ey) };
}

/** The inked stamp face is expensive (grain), so the last one is reused while only the page changes. */
let stampCache: { key: string; canvas: HTMLCanvasElement } | null = null;

export function drawImpression(ctx: CanvasRenderingContext2D, imp: StampImpression, W = PAGE_PX) {
  const design = getStamp(imp.stampId);
  const ink = getInk(imp.inkId).hex;
  const size = W * STAMP_SIZE;
  const key = `${imp.stampId}|${ink}|${size}|${imp.seed}|${fontsDone ? 1 : 0}`;
  if (stampCache?.key !== key) stampCache = { key, canvas: renderStamp(design, ink, size, imp.seed) };
  const stampCanvas = stampCache.canvas;
  const at = clampStamp(imp.stampId, imp.x, imp.y, imp.rot);
  ctx.save();
  ctx.translate(at.x * W, at.y * W);
  ctx.rotate(imp.rot);
  ctx.globalAlpha = 0.86;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(stampCanvas, -stampCanvas.width / 2, -stampCanvas.height / 2);
  ctx.restore();
}

// ---------- stamps ----------
const STAMP_FONT = (px: number, w = 800) => `${w} ${px}px "Bricolage Grotesque", "Arial Black", sans-serif`;

/**
 * Draws a stamp face into its own canvas. `seed` adds ink grain; pass null for
 * a clean face (used on the rubber of the stamp tool).
 */
export function renderStamp(d: StampDesign, colour: string, size: number, seed: number | null): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const h = size * stampAspect(d);
  c.width = Math.ceil(size + 16);
  c.height = Math.ceil(h + 16);
  const ctx = c.getContext('2d')!;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  const label = d.label.toUpperCase();
  const sub = d.sub.toUpperCase();

  if (d.shape === 'rect') {
    const w = size, hh = h;
    ctx.lineWidth = size * 0.022;
    roundRect(ctx, -w / 2 + 4, -hh / 2 + 4, w - 8, hh - 8, 10);
    ctx.stroke();
    ctx.lineWidth = size * 0.008;
    roundRect(ctx, -w / 2 + 16, -hh / 2 + 16, w - 32, hh - 32, 6);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, label, (p) => STAMP_FONT(p), size * 0.16, w - 70);
    ctx.fillText(label, 0, -hh * 0.07);
    ctx.font = STAMP_FONT(size * 0.055, 700);
    ctx.letterSpacing = `${size * 0.02}px`;
    ctx.fillText(`— ${sub} —`, 0, hh * 0.24);
    ctx.letterSpacing = '0px';
  } else if (d.shape === 'oval') {
    const rx = size / 2 - 6, ry = h / 2 - 6;
    ctx.lineWidth = size * 0.02;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = size * 0.007;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 14, ry - 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, label, (p) => STAMP_FONT(p), size * 0.15, rx * 1.6);
    ctx.fillText(label, 0, -ry * 0.08);
    ctx.font = `${size * 0.08}px "Caveat", cursive`;
    ctx.fillText(d.sub, rx * 0.3, ry * 0.45);
  } else {
    // circle + badge share curved text
    const r = size / 2 - 8;
    if (d.shape === 'badge') {
      ctx.lineWidth = size * 0.014;
      ctx.beginPath();
      const teeth = 28;
      for (let i = 0; i <= teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rr = i % 2 ? r : r - size * 0.03;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.lineWidth = size * 0.02;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineWidth = size * 0.008;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    const words = label.split(' ');
    const ring = d.shape === 'badge' ? words.slice(0, 1).join(' ') : `${sub} • ${sub} •`;
    // ring text sits in the band between the inner circle (0.66r) and the outline
    curvedText(ctx, ring, r * 0.8, size * (d.shape === 'badge' ? 0.075 : 0.085), -Math.PI / 2, d.shape !== 'badge');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const inner = d.shape === 'badge' ? words.slice(1) : words;
    const lineH = size * 0.12;
    // badge: main word sits a little high to make room for the small line below it
    const shift = d.shape === 'badge' ? -r * 0.08 : 0;
    const innerR = r * 0.66 - size * 0.02;
    // chord width of the inner circle at height y, so every line stays inside it
    const chord = (y: number, half: number) => 2 * Math.sqrt(Math.max(0, innerR * innerR - (Math.abs(y) + half) ** 2));
    inner.forEach((w, i) => {
      const y = (i - (inner.length - 1) / 2) * lineH + shift;
      fitFont(ctx, w, (p) => STAMP_FONT(p), size * 0.11, Math.min(r * 1.15, chord(y, size * 0.045)));
      ctx.fillText(w, 0, y);
    });
    if (d.shape === 'badge') {
      const y = r * 0.3;
      ctx.letterSpacing = `${size * 0.008}px`;
      fitFont(ctx, `★ ${sub} ★`, (p) => STAMP_FONT(p, 700), size * 0.045, chord(y, size * 0.02));
      ctx.fillText(`★ ${sub} ★`, 0, y);
      ctx.letterSpacing = '0px';
    }
  }

  if (seed !== null) inkGrain(ctx, c, seed);
  return c;
}

function curvedText(ctx: CanvasRenderingContext2D, text: string, radius: number, px: number, centre: number, fullCircle: boolean) {
  ctx.save();
  ctx.font = STAMP_FONT(px, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width + px * 0.18);
  const total = widths.reduce((a, b) => a + b, 0);
  let angle = fullCircle ? -Math.PI / 2 - Math.PI : centre - total / radius / 2;
  const step = fullCircle ? (Math.PI * 2) / total : 1 / radius;
  chars.forEach((ch, i) => {
    const w = widths[i]!;
    angle += (w / 2) * step;
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(ch, 0, -radius);
    ctx.restore();
    angle += (w / 2) * step;
  });
  ctx.restore();
}

function inkGrain(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, seed: number) {
  const rnd = mulberry32(seed);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  // speckles
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.25 + rnd() * 0.75;
    const r = rnd() * 2.2;
    ctx.beginPath();
    ctx.arc(rnd() * c.width, rnd() * c.height, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // uneven pressure: one side lighter
  const g = ctx.createLinearGradient(0, 0, c.width, c.height);
  const a = rnd() * 0.35;
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${0.3 - a * 0.5})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Paper-edge texture for the sides of the page block. */
export function drawPaperEdge(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(0, 0, c.width, c.height);
  const rnd = mulberry32(3);
  for (let y = 0; y < c.height; y += 1.6) {
    ctx.fillStyle = `rgba(110, 95, 80, ${0.05 + rnd() * 0.12})`;
    ctx.fillRect(0, y, c.width, 0.7);
  }
  return c;
}
