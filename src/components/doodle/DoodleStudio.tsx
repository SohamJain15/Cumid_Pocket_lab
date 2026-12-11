import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PEN_INKS, PEN_SIZES, getPenInk, type PenSize } from '@/data/stamps';
import { usePageStrokes, useLab } from '@/store/useLab';
import { surpriseDoodle } from '@/lib/doodles';
import { downloadPage } from '@/lib/download';
import { PagePreview } from '@/components/diary/PagePreview';
import { ChapterMark, Note } from '@/components/ui/Paper';
import { TactileButton } from '@/components/ui/Tactile';
import { toast } from '@/components/ui/Toast';
import { DownloadIcon } from '@/components/ui/Icons';
import type { DoodleStroke } from '@/types';

/** Skip samples closer than this (page units) — keeps strokes light without losing shape */
const MIN_STEP = 0.0016;

export function DoodleStudio() {
  const strokes = usePageStrokes();
  const doodle = useLab((s) => s.doodle);
  const tool = useLab((s) => s.tool);
  const penInkId = useLab((s) => s.penInkId);
  const penSize = useLab((s) => s.penSize);
  const dedicationName = useLab((s) => s.dedicationName);
  const handwriting = useLab((s) => s.handwriting);
  const impression = useLab((s) => s.impression);
  const { setTool, setPenInk, setPenSize, beginStroke, extendStroke, endStroke, undoStroke, clearDoodle, addStrokes, setDraft, setOpen } =
    useLab.getState();
  const reduce = useReducedMotion();

  const surface = useRef<HTMLDivElement>(null);
  const pending = useRef<number[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const raf = useRef(0);
  const drawing = useRef<number | null>(null);
  const [animating, setAnimating] = useState(false);
  const [nib, setNib] = useState<{ x: number; y: number } | null>(null);
  const lastShape = useRef<string | null>(null);

  const ink = getPenInk(penInkId);
  const empty = strokes.length === 0;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const toPage = (e: { clientX: number; clientY: number }) => {
    const r = surface.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  // pointer samples arrive faster than the screen refreshes: batch them per frame
  const flush = () => {
    raf.current = 0;
    if (pending.current.length) {
      extendStroke(pending.current);
      pending.current = [];
    }
  };
  const queue = (x: number, y: number) => {
    const l = last.current;
    if (l && Math.hypot(x - l.x, y - l.y) < MIN_STEP) return;
    last.current = { x, y };
    pending.current.push(x, y);
    if (!raf.current) raf.current = requestAnimationFrame(flush);
  };

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (animating || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    surface.current!.setPointerCapture(e.pointerId);
    drawing.current = e.pointerId;
    setOpen(true);
    const p = toPage(e);
    last.current = p;
    beginStroke(p.x, p.y);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') setNib(toPage(e));
    if (drawing.current !== e.pointerId) return;
    // coalesced events give the full-rate path on fast strokes (Chrome, Edge, Firefox)
    const events = 'getCoalescedEvents' in e.nativeEvent ? e.nativeEvent.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = toPage(ev);
      queue(p.x, p.y);
    }
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (drawing.current !== e.pointerId) return;
    drawing.current = null;
    cancelAnimationFrame(raf.current);
    flush();
    endStroke();
    last.current = null;
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && doodle.length) {
      e.preventDefault();
      undoStroke();
    }
  };

  /** Draws a ready-made doodle stroke by stroke, so you can watch the 3D page fill in. */
  const surprise = () => {
    if (animating) return;
    setOpen(true);
    const { name, strokes: shape } = surpriseDoodle(penInkId, lastShape.current);
    lastShape.current = name;
    if (reduce) {
      addStrokes(shape);
      return;
    }
    setAnimating(true);
    const total = shape.reduce((n, s) => n + s.pts.length / 2, 0);
    const duration = 900;
    const start = performance.now();
    let done = 0; // strokes already committed
    const tick = (now: number) => {
      const shown = Math.min(total, Math.round(((now - start) / duration) * total));
      let count = 0;
      for (let i = 0; i < shape.length; i++) {
        const n = shape[i]!.pts.length / 2;
        if (count + n <= shown) {
          if (i >= done) {
            addStrokes([shape[i]!]);
            done = i + 1;
          }
          count += n;
          continue;
        }
        const partial: DoodleStroke = { ...shape[i]!, pts: shape[i]!.pts.slice(0, Math.max(1, shown - count) * 2) };
        setDraft(partial);
        break;
      }
      if (shown < total) requestAnimationFrame(tick);
      else {
        setDraft(null);
        setAnimating(false);
      }
    };
    requestAnimationFrame(tick);
  };

  const clearAll = () => {
    const snapshot = doodle;
    clearDoodle();
    toast('Doodle cleared', { label: 'Undo', run: () => addStrokes(snapshot) });
  };

  const save = async () => {
    try {
      await downloadPage({ dedicationName, handwriting, impression, doodle });
      toast('Your page is saved as a PNG');
    } catch {
      toast('Couldn’t save the image — try again');
    }
  };

  return (
    <section id="doodle" aria-labelledby="doodle-title" onKeyDown={onKey} className="relative scroll-mt-[calc(46svh+1rem)] lg:scroll-mt-4 bg-pink/30 px-5 py-20 sm:px-10">
      <ChapterMark n="04" label="Doodle corner" />
      <h2 id="doodle-title" className="mt-5 max-w-[12ch] text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
        Scribble a thought.
      </h2>
      <p className="mt-4 max-w-md text-ink/75">
        Draw right on the first page with a finger, mouse or stylus. The 3D diary fills in as you draw.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
        <div className="relative mx-auto w-full max-w-[440px] md:mx-0">
          <div className="relative aspect-square w-full -rotate-[0.6deg] bg-white shadow-[0_22px_40px_-24px_rgba(48,42,53,0.75)]">
            <PagePreview
              dedicationName={dedicationName}
              handwriting={handwriting}
              impression={impression}
              doodle={strokes}
              placeholder
              className="h-full w-full"
              label={empty ? 'First page, no doodle yet' : `First page with your doodle, ${doodle.length} stroke${doodle.length === 1 ? '' : 's'}`}
            />
            {/* drawing surface: touch-none so drawing never scrolls the page */}
            <div
              ref={surface}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onPointerLeave={() => setNib(null)}
              className={`absolute inset-0 touch-none select-none ${tool === 'eraser' ? 'cursor-cell' : 'cursor-none'}`}
              aria-hidden="true"
            />
            {/* nib preview that follows the mouse: shows colour and size before you draw */}
            {nib && tool === 'pen' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute aspect-square min-w-[5px] rounded-full ring-1 ring-white/80"
                style={{
                  left: `${nib.x * 100}%`,
                  top: `${nib.y * 100}%`,
                  // same width as the line it will draw (sizes are fractions of the page width)
                  width: `${PEN_SIZES[penSize] * 100}%`,
                  background: ink.hex,
                  translate: '-50% -50%',
                }}
              />
            )}
            <AnimatePresence>
              {empty && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="pointer-events-none absolute inset-x-0 top-[62%] flex flex-col items-center"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 160 50" className="w-40 text-ink/35" fill="none">
                    <motion.path
                      d="M6 34 C 22 8, 34 8, 40 30 S 62 46, 74 22 S 104 6, 112 30 S 140 40, 154 16"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: [0, 1, 1] }}
                      transition={{ duration: 2.4, times: [0, 0.6, 1], repeat: Infinity, ease: 'easeInOut' }}
                    />
                  </svg>
                  <span className="mt-1 font-hand text-2xl text-ink/45">draw anywhere</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Note className="pointer-events-none absolute -bottom-9 left-2 rotate-[-2deg] text-ink/55">Ctrl/⌘ + Z undoes a stroke</Note>
        </div>

        {/* tools */}
        <div className="space-y-7 md:w-56">
          <fieldset>
            <legend className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">Pen</legend>
            <div className="mt-3 flex gap-3">
              {PEN_INKS.map((k) => {
                const on = tool === 'pen' && k.id === penInkId;
                return (
                  <label key={k.id} className="cursor-pointer rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2">
                    <input type="radio" name="pen-ink" className="sr-only" checked={on} onChange={() => setPenInk(k.id)} />
                    <span className="sr-only">{k.label}</span>
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: on ? 1.12 : 1, y: on ? -3 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                      className={`relative grid h-11 w-11 place-items-center rounded-full ring-offset-2 ring-offset-paper ${on ? 'ring-2 ring-ink' : ''}`}
                      style={{ background: k.hex }}
                    >
                      {on && <PenIcon />}
                    </motion.span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">Nib</legend>
            <div className="mt-3 inline-flex rounded-[10px] bg-paper p-1 ring-1 ring-ink/30">
              {(Object.keys(PEN_SIZES) as PenSize[]).map((sz) => (
                <label key={sz} className="relative cursor-pointer rounded-[8px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink">
                  <input type="radio" name="pen-size" className="sr-only" checked={penSize === sz} onChange={() => setPenSize(sz)} />
                  {penSize === sz && <motion.span layoutId="nib-pill" className="absolute inset-0 rounded-[8px] bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
                  <span className={`relative flex min-h-9 items-center gap-2 px-3.5 text-sm font-semibold capitalize ${penSize === sz ? 'text-paper' : 'text-ink/70'}`}>
                    <span aria-hidden="true" className="rounded-full bg-current" style={{ width: sz === 'fine' ? 5 : 10, height: sz === 'fine' ? 5 : 10 }} />
                    {sz}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-2">
            <TactileButton variant={tool === 'eraser' ? 'ink' : 'paper'} aria-pressed={tool === 'eraser'} onClick={() => setTool(tool === 'eraser' ? 'pen' : 'eraser')}>
              <EraserIcon /> Eraser
            </TactileButton>
            <TactileButton variant="paper" onClick={undoStroke} disabled={!doodle.length || animating} aria-label="Undo last stroke">
              <UndoIcon /> Undo
            </TactileButton>
          </div>

          <div className="flex flex-wrap gap-2">
            <TactileButton variant="butter" onClick={surprise} disabled={animating}>
              ✦ Surprise doodle
            </TactileButton>
            <TactileButton variant="ghost" onClick={clearAll} disabled={!doodle.length || animating}>
              Clear doodle
            </TactileButton>
          </div>

          <div className="border-t border-dashed border-ink/25 pt-5">
            <TactileButton onClick={save} className="w-full">
              <DownloadIcon /> Download my page
            </TactileButton>
            <p className="mt-2 text-xs text-ink/60">Saves a PNG with your name, stamp and doodle. Handy to attach in WhatsApp.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function PenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
function EraserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M8 20h12M5 15l8-8 6 6-6 6H9l-4-4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
function UndoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
