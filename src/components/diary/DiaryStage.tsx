import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { COVERS, coverIndex, getCover } from '@/data/covers';
import { useLab } from '@/store/useLab';
import { hasWebGL } from '@/lib/env';
import { useTypedWord } from '@/hooks/useEasterEgg';
import { Magnetic, TactileButton } from '@/components/ui/Tactile';
import { Note, Tape } from '@/components/ui/Paper';
import { DiaryFallback } from './DiaryFallback';

const DiaryScene = lazy(() => import('./DiaryScene'));

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[PocketLab] 3D scene failed, showing 2D fallback.', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * The sticky "desk" that holds the 3D diary while the chapters scroll past.
 * Owns: specimen label, open/close + shuffle controls, WebGL fallback, easter egg.
 */
export function DiaryStage({ hideStamp = false }: { hideStamp?: boolean }) {
  const coverId = useLab((s) => s.coverId);
  const isOpen = useLab((s) => s.isOpen);
  const toggleOpen = useLab((s) => s.toggleOpen);
  const shuffle = useLab((s) => s.shuffleCover);
  const doSpin = useLab((s) => s.doSpin);
  const cover = getCover(coverId);
  const n = coverIndex(coverId) + 1;

  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [egg, setEgg] = useState(false);
  useEffect(() => setWebgl(hasWebGL()), []);

  // easter egg — type "pakka" anywhere
  const onEgg = useCallback(() => {
    doSpin();
    setEgg(true);
    window.setTimeout(() => setEgg(false), 2600);
  }, [doSpin]);
  useTypedWord('pakka', onEgg);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* backdrop card takes the tone of the selected cover */}
      <motion.div
        aria-hidden="true"
        className="absolute left-1/2 top-[50%] aspect-square w-[min(74%,560px)] -translate-x-1/2 -translate-y-1/2 rounded-[3px]"
        animate={{ backgroundColor: cover.tone, rotate: isOpen ? -2 : -5 }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
        style={{ opacity: 0.32 }}
      />
      <Tape className="left-[16%] top-[17%] -rotate-[28deg]" />
      <Tape className="right-[14%] bottom-[22%] rotate-[22deg]" color="rgba(220,204,245,0.85)" />

      {/* the diary */}
      <div className="absolute inset-0">
        {webgl === false ? (
          <DiaryFallback reason="Your browser can’t show 3D right now — here’s the flat version." />
        ) : webgl ? (
          <SceneBoundary fallback={<DiaryFallback reason="3D hiccup — here’s the flat version." />}>
            <Suspense fallback={null}>
              <DiaryScene hideStamp={hideStamp} onReady={() => setReady(true)} />
            </Suspense>
          </SceneBoundary>
        ) : null}
        {webgl && !ready && (
          <div className="absolute inset-0 grid place-items-center">
            <img src={cover.src} alt="" className="w-[42%] max-w-[300px] animate-pulse rounded-[4px] opacity-70 shadow-lg" />
          </div>
        )}
      </div>

      {/* specimen label */}
      <div className="pointer-events-none absolute left-4 top-4 sm:left-8 sm:top-7">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">
          Specimen <span className="tabular-nums">{String(n).padStart(2, '0')}</span>/{COVERS.length}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2
            key={cover.id}
            initial={{ y: 10, opacity: 0, rotate: -1 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="mt-1 max-w-[15ch] font-display text-[1.6rem] leading-[0.95] tracking-tight text-ink sm:text-[2.1rem]"
            aria-live="polite"
          >
            {cover.name}
          </motion.h2>
        </AnimatePresence>
      </div>

      <Note className="pointer-events-none absolute right-5 top-6 hidden rotate-[6deg] sm:block">
        drag to turn it ↻
      </Note>

      <AnimatePresence>
        {egg && (
          <motion.p
            initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: -6 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-none absolute left-1/2 top-[18%] -translate-x-1/2 rounded-sm bg-butter px-4 py-1 font-hand text-2xl text-ink shadow-md"
            role="status"
          >
            kal se pakka. promise. ✦
          </motion.p>
        )}
      </AnimatePresence>

      {/* controls */}
      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2 px-3 sm:bottom-6 sm:gap-3">
        <Magnetic>
          <TactileButton onClick={toggleOpen} aria-pressed={isOpen} className="min-w-[9.5rem]">
            <BookIcon open={isOpen} />
            {isOpen ? 'Close diary' : 'Open diary'}
          </TactileButton>
        </Magnetic>
        <Magnetic>
          <TactileButton variant="paper" onClick={shuffle} aria-label="Shuffle to a random cover">
            <DieIcon /> Shuffle
          </TactileButton>
        </Magnetic>
      </div>
    </div>
  );
}

function BookIcon({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="16" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 3.5v5M10 3.5v5M13 3.5v5M16 3.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      {open && <path d="M7 12h10M7 15.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}

function DieIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" stroke="currentColor" strokeWidth="1.8" transform="rotate(-8 12 12)" />
      <circle cx="8.5" cy="8.8" r="1.4" fill="currentColor" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      <circle cx="15.5" cy="15.2" r="1.4" fill="currentColor" />
    </svg>
  );
}
