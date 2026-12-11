import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { motion, useAnimate, useReducedMotion } from 'framer-motion';
import { INKS, STAMPS, getInk, getStamp } from '@/data/stamps';
import { usePageStrokes, useLab } from '@/store/useLab';
import { clampStamp, ensureCanvasFonts, renderStamp } from '@/lib/pageArt';
import { PagePreview } from '@/components/diary/PagePreview';
import { ChapterMark, Note } from '@/components/ui/Paper';
import { TactileButton } from '@/components/ui/Tactile';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Renders each stamp face once per ink, after fonts are ready. */
function useStampFaces(inkHex: string) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    ensureCanvasFonts().then(() => setReady(true));
  }, []);
  return useMemo(() => {
    if (!ready) return {} as Record<string, string>;
    return Object.fromEntries(STAMPS.map((s) => [s.id, renderStamp(s, inkHex, 220, null).toDataURL()]));
  }, [ready, inkHex]);
}

export function StampStudio() {
  const activeStampId = useLab((s) => s.activeStampId);
  const activeInkId = useLab((s) => s.activeInkId);
  const setActiveStamp = useLab((s) => s.setActiveStamp);
  const setActiveInk = useLab((s) => s.setActiveInk);
  const pressStamp = useLab((s) => s.pressStamp);
  const clearStamp = useLab((s) => s.clearStamp);
  const setOpen = useLab((s) => s.setOpen);
  const impression = useLab((s) => s.impression);
  const dedicationName = useLab((s) => s.dedicationName);
  const handwriting = useLab((s) => s.handwriting);
  const doodle = usePageStrokes();

  const ink = getInk(activeInkId);
  const faces = useStampFaces(ink.hex);
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate();
  const [tool, setTool] = useState<{ x: number; y: number } | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; k: number } | null>(null);
  const busy = useRef(false);

  async function stampAt(x: number, y: number) {
    if (busy.current) return;
    // land the tool exactly where the ink will go (whole stamp on the page, below the header)
    const rot = (Math.random() - 0.5) * 0.35;
    const { x: px, y: py } = clampStamp(activeStampId, clamp(x, 0, 1), clamp(y, 0, 1), rot);
    setOpen(true);
    if (reduce) {
      pressStamp(px, py, rot);
      return;
    }
    busy.current = true;
    setTool({ x: px, y: py });
    await new Promise((r) => requestAnimationFrame(r));
    const el = '[data-stamp-tool]';
    // 1. lift
    await animate(el, { opacity: [0, 1], y: [-40, -70], scaleY: 1, scaleX: 1 }, { duration: 0.22, ease: 'easeOut' });
    // 2. move down
    await animate(el, { y: 0 }, { duration: 0.2, ease: [0.6, 0, 0.9, 0.5] });
    // 3. compress + ink transfers: the page takes the hit and ink spreads out
    pressStamp(px, py, rot);
    setRipple({ x: px, y: py, k: Date.now() });
    animate('[data-page]', { x: [0, -4, 3, -1, 0], y: [0, 3, -1, 0], scale: [1, 0.982, 1] }, { duration: 0.32, ease: 'easeOut' });
    await animate(el, { scaleY: 0.86, scaleX: 1.03 }, { duration: 0.08, ease: 'easeOut' });
    await animate(el, { scaleY: 1, scaleX: 1 }, { duration: 0.12 });
    // 4. lift away
    await animate(el, { y: -90, opacity: 0 }, { duration: 0.32, ease: 'easeIn' });
    setTool(null);
    busy.current = false;
  }

  const onPageClick = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    stampAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };

  const active = getStamp(activeStampId);

  return (
    <section id="stamps" aria-labelledby="stamps-title" className="relative scroll-mt-[calc(46svh+1rem)] lg:scroll-mt-4 px-5 py-20 sm:px-10">
      <ChapterMark n="03" label="Rubber stamp studio" />
      <h2 id="stamps-title" className="mt-5 max-w-[12ch] text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
        Stamp it. Make it official.
      </h2>
      <p className="mt-4 max-w-md text-ink/75">
        Pick a stamp, choose an ink, then tap the page where you want it. It lands on the 3D diary too. A digital
        concept, just for the preview and for fun.
      </p>

      {/* stamp rack */}
      <div role="radiogroup" aria-label="Stamp design" className="mt-10 flex gap-3 overflow-x-auto pb-4 no-scrollbar sm:gap-4">
        {STAMPS.map((s, i) => {
          const on = s.id === activeStampId;
          return (
            <motion.button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setActiveStamp(s.id)}
              animate={{ y: on ? -10 : 0, rotate: on ? 0 : [-2, 1.5, -1, 2][i] }}
              whileHover={{ y: on ? -10 : -4 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="group flex w-[7.5rem] shrink-0 flex-col items-center focus-visible:outline-none sm:w-[8.5rem]"
            >
              <span className={`grid aspect-square w-full place-items-center rounded-[6px] bg-paper p-2 ring-1 transition-shadow group-focus-visible:ring-2 ${on ? 'shadow-[3px_4px_0_0_#302a35] ring-ink' : 'ring-ink/20'}`}>
                {faces[s.id] ? <img src={faces[s.id]} alt="" className="max-h-full max-w-full" /> : <span className="h-16 w-16 rounded-full bg-ink/5" />}
              </span>
              {/* wooden base */}
              <span aria-hidden="true" className="mt-[-2px] h-3 w-[86%] rounded-b-[4px] bg-gradient-to-b from-[#c89a68] to-[#9c6e43]" />
              <span className="mt-2 text-center text-[12px] font-semibold leading-tight">{s.label}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
        {/* page preview + stamp tool */}
        <div ref={scope} className="relative mx-auto w-full max-w-[440px] md:mx-0">
          <div
            role="button"
            tabIndex={0}
            aria-label={`Stamp “${active.label}” on the page`}
            onClick={onPageClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                stampAt(0.5 + (Math.random() - 0.5) * 0.3, 0.66 + (Math.random() - 0.5) * 0.2);
              }
            }}
            data-page
            className="relative aspect-square w-full cursor-crosshair rotate-[0.8deg] bg-white shadow-[0_22px_40px_-24px_rgba(48,42,53,0.75)] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4"
          >
            <PagePreview
              dedicationName={dedicationName}
              handwriting={handwriting}
              impression={impression}
              doodle={doodle}
              placeholder
              className="h-full w-full"
              label="First page preview with your stamp"
            />
          </div>

          {ripple && (
            <motion.span
              key={ripple.k}
              aria-hidden="true"
              className="pointer-events-none absolute z-[5] aspect-square w-[46%] rounded-full border-[3px]"
              style={{ left: `${ripple.x * 100}%`, top: `${ripple.y * 100}%`, translate: '-50% -50%', borderColor: ink.hex }}
              initial={{ scale: 0.5, opacity: 0.55 }}
              animate={{ scale: 1.25, opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              onAnimationComplete={() => setRipple(null)}
            />
          )}
          {tool && (
            <div
              data-stamp-tool
              aria-hidden="true"
              className="pointer-events-none absolute z-10 w-[40%] origin-bottom"
              style={{ left: `${tool.x * 100}%`, top: `${tool.y * 100}%`, translate: '-50% -100%', opacity: 0 }}
            >
              <StampTool label={active.label} inkHex={ink.hex} />
            </div>
          )}
          {!impression && <Note className="pointer-events-none absolute -bottom-9 right-2 rotate-[-3deg] text-ink/60">tap the page to stamp ↑</Note>}
        </div>

        {/* ink pads */}
        <div className="md:w-48">
          <fieldset>
            <legend className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">Ink pad</legend>
            <div className="mt-4 flex gap-3 md:flex-col">
              {INKS.map((k) => {
                const on = k.id === activeInkId;
                return (
                  <label key={k.id} className="flex cursor-pointer items-center gap-3 rounded-md p-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink">
                    <input type="radio" name="ink" className="sr-only" checked={on} onChange={() => setActiveInk(k.id)} />
                    <span
                      aria-hidden="true"
                      className={`grid h-11 w-11 place-items-center rounded-full ring-offset-2 ring-offset-paper transition ${on ? 'ring-2 ring-ink' : ''}`}
                      style={{ background: `radial-gradient(circle at 40% 35%, ${k.hex}cc, ${k.hex})` }}
                    />
                    <span className={`hidden text-sm md:inline ${on ? 'font-semibold' : 'text-ink/70'}`}>{k.label}</span>
                    <span className="sr-only md:hidden">{k.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-8 flex flex-wrap gap-2">
            <TactileButton onClick={() => stampAt(0.5 + (Math.random() - 0.5) * 0.3, 0.68)}>Stamp it</TactileButton>
            <TactileButton variant="ghost" onClick={clearStamp} disabled={!impression}>
              Remove stamp
            </TactileButton>
          </div>
        </div>
      </div>

      <p className="mt-14 max-w-md border-l-2 border-rubber/70 pl-3 text-sm text-ink/65">
        Stamps are a Pocket Lab preview, not a CUMID product option. Your stamp choice is included in your WhatsApp
        message only as a note.
      </p>
    </section>
  );
}

/** Side view of a wooden rubber stamp. */
function StampTool({ label, inkHex }: { label: string; inkHex: string }) {
  return (
    <div className="flex flex-col items-center drop-shadow-[0_10px_8px_rgba(48,42,53,0.35)]">
      <div className="aspect-square w-[34%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#8a5a3a,#4c2e1c)]" />
      <div className="-mt-1 h-5 w-[16%] bg-gradient-to-r from-[#5b3a24] via-[#8a5d3c] to-[#5b3a24]" />
      <div className="relative flex h-10 w-full items-center justify-center rounded-t-[6px] bg-gradient-to-b from-[#d7a876] via-[#c08b5a] to-[#9b6b41]">
        <span className="max-w-[86%] truncate rounded-[2px] bg-paper px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ink">{label}</span>
      </div>
      <div className="h-2 w-[96%] rounded-b-[3px]" style={{ background: inkHex }} />
    </div>
  );
}
