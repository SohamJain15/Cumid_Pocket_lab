import { motion } from 'framer-motion';
import { useRef, type KeyboardEvent } from 'react';
import { COVERS } from '@/data/covers';
import { useLab } from '@/store/useLab';
import { ChapterMark, InkCircle, Note, Tape } from '@/components/ui/Paper';
import { TactileButton } from '@/components/ui/Tactile';
import { flyToDesk } from '@/lib/flyToDesk';

/** Hand-tuned scatter so the wall reads like prints pinned up, not a product grid. */
const LAYOUT: { rot: number; span?: 'big' | 'wide'; tape?: string; nudge?: number }[] = [
  { rot: -2.5, span: 'big', tape: 'left' },
  { rot: 3, nudge: 14 },
  { rot: -1.5 },
  { rot: 2.2, tape: 'right' },
  { rot: -3.2, nudge: -8 },
  { rot: 1.4, span: 'big', tape: 'right' },
  { rot: -2 },
  { rot: 2.8, nudge: 10 },
  { rot: -1, tape: 'left' },
  { rot: 3.4 },
  { rot: -2.6, nudge: 12 },
  { rot: 1.8, span: 'big', tape: 'left' },
  { rot: -1.2 },
];

export function CoverWall() {
  const coverId = useLab((s) => s.coverId);
  const setCover = useLab((s) => s.setCover);
  const shuffle = useLab((s) => s.shuffleCover);
  const listRef = useRef<HTMLDivElement>(null);

  // roving arrow-key navigation across the wall (radiogroup pattern)
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + COVERS.length) % COVERS.length;
    setCover(COVERS[next]!.id);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <section id="covers" aria-labelledby="covers-title" className="relative scroll-mt-[calc(46svh+1rem)] px-5 py-20 sm:px-10 lg:scroll-mt-4">
      <ChapterMark n="01" label="The cover wall" />
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <h2 id="covers-title" className="max-w-[14ch] text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
          Thirteen moods. Pick yours.
        </h2>
        <TactileButton variant="paper" onClick={shuffle} className="mb-1">
          Surprise me
        </TactileButton>
      </div>
      <p className="mt-4 max-w-md text-ink/70">
        Every cover here is the real CUMID artwork. Tap one and watch it land on the diary.
      </p>

      <div
        ref={listRef}
        role="radiogroup"
        aria-label="Diary covers"
        className="mt-12 grid grid-flow-row-dense grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-9 xl:grid-cols-4"
      >
        {COVERS.map((c, i) => {
          const l = LAYOUT[i] ?? { rot: 0 };
          const selected = c.id === coverId;
          return (
            <motion.button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${c.name}, cover ${i + 1} of ${COVERS.length}`}
              tabIndex={selected ? 0 : -1}
              onClick={(e) => {
                if (c.id !== coverId) flyToDesk(e.currentTarget.querySelector('img') ?? e.currentTarget, c.src);
                setCover(c.id);
              }}
              onKeyDown={(e) => onKey(e, i)}
              initial={{ opacity: 0, y: 24, rotate: l.rot }}
              whileInView={{ opacity: 1, y: 0, rotate: l.rot }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ rotate: 0, y: -6, transition: { type: 'spring', stiffness: 300, damping: 18 } }}
              whileTap={{ scale: 0.96 }}
              className={`group relative text-left focus-visible:outline-none ${l.span === 'big' ? 'col-span-2 row-span-2' : ''}`}
              style={{ marginTop: l.nudge ?? 0 }}
            >
              <span
                className={`relative block bg-white p-[5%] pb-[16%] shadow-[0_1px_0_rgba(48,42,53,0.12),0_14px_24px_-16px_rgba(48,42,53,0.55)] transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-ink ${
                  selected ? 'shadow-[0_1px_0_rgba(48,42,53,0.12),0_22px_34px_-16px_rgba(48,42,53,0.65)]' : ''
                }`}
              >
                <img
                  src={c.src}
                  alt=""
                  width={1200}
                  height={1200}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="block aspect-square w-full object-contain"
                />
                <span className="absolute inset-x-[5%] bottom-[3%] flex items-baseline justify-between gap-2">
                  <span className={`truncate font-hand leading-none text-ink ${l.span === 'big' ? 'text-[clamp(1.1rem,2vw,1.6rem)]' : 'text-[clamp(0.85rem,1.1vw,1.1rem)]'}`}>
                    {c.name}
                  </span>
                  <span className="font-display text-[10px] tabular-nums text-ink/45">{String(i + 1).padStart(2, '0')}</span>
                </span>
              </span>
              {l.tape && <Tape className={`-top-3 ${l.tape === 'left' ? '-left-3 -rotate-[32deg]' : '-right-3 rotate-[30deg]'}`} color={i % 2 ? 'rgba(245,200,216,0.85)' : undefined} />}
              {selected && (
                <>
                  <InkCircle className="pointer-events-none absolute -inset-[7%] h-[114%] w-[114%] text-[#c8372d]" />
                  <span
                    className="sticker absolute -right-2 -top-3 z-10 rounded-full bg-rubber px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wide text-paper shadow-md sm:text-xs"
                    style={{ ['--r' as string]: '8deg', transform: 'rotate(8deg)' }}
                  >
                    on the desk
                  </span>
                </>
              )}
            </motion.button>
          );
        })}
      </div>

      <Note className="mt-10 block -rotate-1 text-ink/60">← → arrow keys work here too.</Note>
    </section>
  );
}
