import { useEffect, useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { HANDWRITINGS } from '@/data/stamps';
import { MAX_NAME, useLab } from '@/store/useLab';
import { ChapterMark, Note } from '@/components/ui/Paper';

export function DedicationStudio() {
  const name = useLab((s) => s.dedicationName);
  const setName = useLab((s) => s.setDedicationName);
  const handwriting = useLab((s) => s.handwriting);
  const setHandwriting = useLab((s) => s.setHandwriting);
  const setOpen = useLab((s) => s.setOpen);
  const inputId = useId();
  const ref = useRef<HTMLElement>(null);

  // Open the diary once when the user scrolls this chapter into view, so the page shows.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.55 && r.bottom > window.innerHeight * 0.3) {
        setOpen(true);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [setOpen]);

  const preview = name.trim() || 'your name';
  const hw = HANDWRITINGS.find((h) => h.id === handwriting) ?? HANDWRITINGS[0]!;

  return (
    <section ref={ref} id="dedication" aria-labelledby="dedication-title" className="relative scroll-mt-[calc(46svh+1rem)] lg:scroll-mt-4 bg-lavender/45 px-5 py-20 sm:px-10">
      <ChapterMark n="02" label="Dedication page" />
      <h2 id="dedication-title" className="mt-5 max-w-[13ch] text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
        Put your name on page one.
      </h2>
      <p className="mt-4 max-w-md text-ink/75">
        Type it and watch the first page of the 3D diary fill in. Pick a hand that feels like yours.
      </p>

      <div className="relative mt-10 max-w-xl -rotate-[0.6deg] bg-paper p-6 shadow-[0_18px_40px_-26px_rgba(48,42,53,0.7)] sm:p-8">
        <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-70" />
        <label htmlFor={inputId} className="relative block text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">
          This diary belongs to
        </label>
        <input
          id={inputId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => setOpen(true)}
          maxLength={MAX_NAME}
          autoComplete="given-name"
          placeholder="your name"
          aria-describedby={`${inputId}-hint`}
          className="relative mt-2 w-full border-0 border-b-2 border-ink/50 bg-transparent pb-1 pt-1 text-[#2B2A5E] outline-none placeholder:text-ink/25 focus:border-ink"
          style={{
            fontFamily: `"${hw.family}", cursive`,
            // Each hand has a very different width and height at the same size (Fancy loops is
            // much wider and taller), so scale per hand and by viewport. A roomy line height
            // stops the input from clipping tall loops and descenders.
            fontSize: `calc(${hw.scale} * clamp(1.7rem, 7vw, 2.6rem))`,
            lineHeight: 1.7,
          }}
        />
        <p id={`${inputId}-hint`} className="relative mt-2 flex justify-between text-xs text-ink/55">
          <span>Letters, emoji, nicknames — all fine.</span>
          <span className="tabular-nums">
            {name.length}/{MAX_NAME}
          </span>
        </p>
      </div>

      <fieldset className="mt-10">
        <legend className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">Handwriting</legend>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HANDWRITINGS.map((h, i) => {
            const active = h.id === handwriting;
            return (
              <label
                key={h.id}
                className={`relative cursor-pointer rounded-[4px] border px-3 pb-3 pt-2 transition-[background,transform] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${
                  active ? 'border-ink bg-paper shadow-[3px_3px_0_0_#302a35]' : 'border-ink/25 bg-paper/50 hover:-translate-y-0.5 hover:bg-paper'
                }`}
                style={{ rotate: `${[-1.2, 0.8, -0.5, 1.1][i]}deg` }}
              >
                <input
                  type="radio"
                  name="handwriting"
                  value={h.id}
                  checked={active}
                  onChange={() => {
                    setHandwriting(h.id);
                    setOpen(true);
                  }}
                  className="sr-only"
                />
                <span className="block truncate pb-0.5 leading-[1.6]" style={{ fontFamily: `"${h.family}", cursive`, fontSize: `${1.7 * h.scale + 0.25}rem` }}>
                  {preview}
                </span>
                <span className="mt-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-ink/55">{h.label}</span>
                {active && (
                  <motion.span layoutId="hw-tick" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-xs text-paper" aria-hidden="true">
                    ✓
                  </motion.span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Note className="mt-8 block max-w-md rotate-[-1deg] text-[1.2rem] text-ink/65">
        * digital preview only — ask CUMID on WhatsApp if you’d like your name on the real thing.
      </Note>
    </section>
  );
}
