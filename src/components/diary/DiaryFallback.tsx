import { AnimatePresence, motion } from 'framer-motion';
import { getCover } from '@/data/covers';
import { usePageStrokes, useLab } from '@/store/useLab';
import { PagePreview } from './PagePreview';

/** Shown when WebGL is unavailable or the 3D scene crashes. Still fully usable. */
export function DiaryFallback({ reason }: { reason: string }) {
  const coverId = useLab((s) => s.coverId);
  const isOpen = useLab((s) => s.isOpen);
  const dedicationName = useLab((s) => s.dedicationName);
  const handwriting = useLab((s) => s.handwriting);
  const impression = useLab((s) => s.impression);
  const doodle = usePageStrokes();
  const cover = getCover(coverId);

  return (
    <div className="absolute inset-0 grid place-items-center p-8">
      <div className="relative aspect-square w-[min(68%,420px)]" style={{ perspective: 1200 }}>
        <div className="absolute inset-0 rounded-[6px] bg-white shadow-[0_18px_40px_-18px_rgba(48,42,53,0.5)]">
          <PagePreview dedicationName={dedicationName} handwriting={handwriting} impression={impression} doodle={doodle} className="h-full w-full rounded-[6px]" />
        </div>
        <AnimatePresence initial={false}>
          <motion.img
            key={cover.id}
            src={cover.src}
            alt={`${cover.name} cover`}
            className="absolute inset-0 h-full w-full origin-top rounded-[6px] object-contain shadow-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, rotateX: isOpen ? 178 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 90, damping: 16 }}
            style={{ backfaceVisibility: 'hidden' }}
          />
        </AnimatePresence>
      </div>
      <p className="absolute bottom-24 left-1/2 w-max max-w-[90%] -translate-x-1/2 text-center font-hand text-lg text-ink/70">
        {reason}
      </p>
    </div>
  );
}
