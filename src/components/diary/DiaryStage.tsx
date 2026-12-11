import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { COVERS, coverIndex, getCover } from '@/data/covers';
import { useLab } from '@/store/useLab';
import { hasWebGL } from '@/lib/env';
import { useTypedWord } from '@/hooks/useEasterEgg';
import { Magnetic, TactileButton } from '@/components/ui/Tactile';
import { Tape } from '@/components/ui/Paper';
import { useFinePointer } from '@/hooks/useMedia';
import { DiaryFallback } from './DiaryFallback';
import { JourneyBar } from './JourneyBar';

const HINT_KEY = 'pocketlab:hint-seen';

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

  const coverNonce = useLab((s) => s.coverNonce);
  const fine = useFinePointer();
  const reduce = useReducedMotion();

  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [egg, setEgg] = useState(false);
  const [hint, setHint] = useState(false);
  useEffect(() => setWebgl(hasWebGL()), []);

  // first-visit hint: how to handle the diary. Gone after the first drag, tap or key press.
  useEffect(() => {
    if (!ready) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(HINT_KEY) === '1';
    } catch {
      /* storage blocked: just show the hint */
    }
    if (seen) return;
    const t = window.setTimeout(() => setHint(true), 900);
    return () => window.clearTimeout(t);
  }, [ready]);
  const dismissHint = useCallback(() => {
    setHint(false);
    try {
      sessionStorage.setItem(HINT_KEY, '1');
    } catch {
      /* ignore */
    }
  }, []);

  // easter egg — type "pakka" anywhere
  const onEgg = useCallback(() => {
    doSpin();
    setEgg(true);
    window.setTimeout(() => setEgg(false), 2600);
  }, [doSpin]);
  useTypedWord('pakka', onEgg);

  return (
    <div className="relative h-full w-full overflow-hidden" data-diary-stage>
      {/* backdrop card takes the tone of the selected cover; also the landing spot for covers flown in from the wall */}
      <motion.div
        aria-hidden="true"
        data-diary-target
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
              <DiaryScene hideStamp={hideStamp} onReady={() => setReady(true)} onInteract={dismissHint} />
            </Suspense>
          </SceneBoundary>
        ) : null}
        <AnimatePresence>
          {webgl && !ready && (
            <motion.div key="placeholder" exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35 }} className="pointer-events-none absolute inset-0 grid place-items-center">
              <img src={cover.src} alt="" className="w-[42%] max-w-[300px] animate-pulse rounded-[4px] opacity-70 shadow-lg" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* confetti of cover colours on every cover swap */}
      {!reduce && coverNonce > 0 && <SwapBurst key={coverNonce} colors={[cover.tone, cover.ink, '#F6E6A9', '#F5C8D8']} />}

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

      {/* progress + jump links, under the cover name */}
      <div className="absolute left-4 top-[4.6rem] sm:left-8 sm:top-[6.2rem]">
        <JourneyBar />
      </div>

      <AnimatePresence>
        {hint && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="absolute inset-x-0 bottom-[4.6rem] flex justify-center sm:bottom-[6rem]"
          >
            <p role="status" className="pointer-events-none flex items-center gap-2 rounded-full bg-ink/90 px-3.5 py-1.5 text-[12.5px] font-medium text-paper shadow-lg">
              <motion.span
                aria-hidden="true"
                animate={{ x: [0, 9, -9, 0], rotate: [0, 12, -12, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                👆
              </motion.span>
              {fine ? 'Drag to spin · double-click to open · arrow keys work too' : 'Swipe to spin · double-tap to open'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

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
          <TactileButton
            onClick={() => {
              toggleOpen();
              dismissHint();
            }}
            aria-pressed={isOpen}
            className="min-w-[9.5rem]"
          >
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

/** Little burst of paper confetti from the middle of the desk. */
function SwapBurst({ colors }: { colors: string[] }) {
  const pieces = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const r = 120 + Math.random() * 110;
    return { a, r, c: colors[i % colors.length]!, star: i % 3 === 0, rot: (Math.random() - 0.5) * 540, d: Math.random() * 0.08 };
  });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: p.star ? 14 : 9, height: p.star ? 14 : 14, marginLeft: -6, marginTop: -6 }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{ x: Math.cos(p.a) * p.r, y: Math.sin(p.a) * p.r * 0.8 + 40, opacity: [0, 1, 1, 0], scale: 1, rotate: p.rot }}
          transition={{ duration: 0.95, delay: 0.18 + p.d, ease: [0.15, 0.7, 0.3, 1] }}
        >
          {p.star ? (
            <svg viewBox="0 0 20 20" className="h-full w-full" fill={p.c}>
              <path d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z" stroke="rgba(48,42,53,0.35)" strokeWidth="0.8" />
            </svg>
          ) : (
            <span className="block h-full w-full rounded-[2px] ring-1 ring-ink/20" style={{ background: p.c }} />
          )}
        </motion.span>
      ))}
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
