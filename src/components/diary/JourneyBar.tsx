import { AnimatePresence, motion } from 'framer-motion';
import { useLab } from '@/store/useLab';

/**
 * "Your diary" progress: cover → name → stamp → doodle → order. Always visible on
 * the sticky desk, so a new visitor sees what's left to try and can jump to any
 * step (on phones this doubles as the section menu, since the header links are hidden).
 */
export function JourneyBar() {
  const coverChosen = useLab((s) => s.coverChosen);
  const hasName = useLab((s) => s.dedicationName.trim().length > 0);
  const hasStamp = useLab((s) => !!s.impression);
  const hasDoodle = useLab((s) => s.doodle.length > 0);

  const steps = [
    { href: '#covers', label: 'Cover', done: coverChosen },
    { href: '#dedication', label: 'Name', done: hasName },
    { href: '#stamps', label: 'Stamp', done: hasStamp },
    { href: '#doodle', label: 'Doodle', done: hasDoodle },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const ready = doneCount === steps.length;
  const next = steps.find((s) => !s.done);

  return (
    <nav aria-label={`Your diary: ${doneCount} of ${steps.length} steps done`} className="pointer-events-auto">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/55">
        Your diary <span className="tabular-nums">· {doneCount}/{steps.length}</span>
      </p>
      <ol className="flex items-center gap-1 sm:gap-1.5">
        {steps.map((s, i) => {
          const isNext = s === next;
          return (
            <li key={s.href} className="flex items-center gap-1 sm:gap-1.5">
              <a
                href={s.href}
                aria-label={`${s.label}: ${s.done ? 'done' : isNext ? 'up next' : 'not yet'}`}
                className={`group flex h-8 items-center gap-1.5 rounded-full pl-1 pr-1 text-[12px] font-semibold transition-colors sm:pr-2.5 ${
                  s.done ? 'bg-ink text-paper' : isNext ? 'bg-paper text-ink ring-1 ring-ink' : 'bg-paper/70 text-ink/60 ring-1 ring-ink/20 hover:ring-ink/60'
                }`}
              >
                <span className={`relative grid h-6 w-6 place-items-center rounded-full text-[11px] ${s.done ? 'bg-butter text-ink' : 'bg-ink/5'}`}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {s.done ? (
                      <motion.span
                        key="tick"
                        initial={{ scale: 0, rotate: -40 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                        aria-hidden="true"
                      >
                        ✓
                      </motion.span>
                    ) : (
                      <motion.span key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true" className="tabular-nums">
                        {i + 1}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {isNext && (
                    <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full ring-2 ring-ink/30 [animation-duration:1.8s]" />
                  )}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </a>
              {i < steps.length - 1 && <span aria-hidden="true" className={`h-px w-1.5 sm:w-2.5 ${s.done ? 'bg-ink' : 'bg-ink/25'}`} />}
            </li>
          );
        })}
        <li className="ml-1">
          <motion.a
            href="#order"
            animate={ready ? { scale: [1, 1.08, 1] } : { scale: 1 }}
            transition={ready ? { duration: 1.4, repeat: Infinity, repeatDelay: 1.2 } : {}}
            className={`flex h-8 items-center rounded-full px-3 text-[12px] font-bold ${ready ? 'bg-rubber text-paper shadow-[0_2px_0_0_#7d1f19]' : 'text-ink/70 underline decoration-ink/30 underline-offset-4'}`}
          >
            {ready ? 'Order →' : 'Order'}
          </motion.a>
        </li>
      </ol>
    </nav>
  );
}
