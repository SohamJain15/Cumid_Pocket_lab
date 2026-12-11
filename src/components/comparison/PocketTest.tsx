import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { getCover } from '@/data/covers';
import { PRODUCT } from '@/data/product';
import { useLab } from '@/store/useLab';
import { ChapterMark, Note } from '@/components/ui/Paper';
import { TactileButton } from '@/components/ui/Tactile';

/**
 * Everyday-carry comparison. Reference objects use published manufacturer
 * dimensions; the diary is drawn at an ILLUSTRATIVE size because CUMID has not
 * published final dimensions yet. Update DIARY_ILLUSTRATIVE_MM once confirmed.
 */
const DIARY_ILLUSTRATIVE_MM = 90;

type ItemId = 'diary' | 'phone' | 'buds' | 'keys';
interface Item {
  id: ItemId;
  w: number; // mm
  h: number; // mm
  label: string;
  source: string;
  verified: boolean;
}

const ITEMS: Item[] = [
  { id: 'diary', w: DIARY_ILLUSTRATIVE_MM, h: DIARY_ILLUSTRATIVE_MM, label: 'CUMID pocket diary', source: 'Illustrative size — exact dimensions shared by CUMID before production', verified: false },
  { id: 'phone', w: 71.6, h: 147.6, label: 'Smartphone', source: 'e.g. iPhone 15 — 147.6 × 71.6 mm (Apple spec)', verified: true },
  { id: 'buds', w: 60.6, h: 45.2, label: 'Earbuds case', source: 'e.g. AirPods Pro 2 case — 60.6 × 45.2 mm (Apple spec)', verified: true },
  { id: 'keys', w: 62, h: 70, label: 'House keys', source: 'Keys vary — drawn at a typical size', verified: false },
];

type Layout = Record<ItemId, { x: number; y: number; r: number }>;
// fractions of desk size (centre of each item)
const SCATTER: Layout = {
  diary: { x: 0.33, y: 0.5, r: -6 },
  phone: { x: 0.64, y: 0.47, r: 9 },
  buds: { x: 0.86, y: 0.3, r: -14 },
  keys: { x: 0.85, y: 0.74, r: 22 },
};
const LINEUP: Layout = {
  diary: { x: 0.2, y: 0.6, r: 0 },
  phone: { x: 0.45, y: 0.5, r: 0 },
  buds: { x: 0.66, y: 0.66, r: 0 },
  keys: { x: 0.85, y: 0.64, r: 0 },
};

export default function PocketTest() {
  const coverId = useLab((s) => s.coverId);
  const cover = getCover(coverId);
  const desk = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [mode, setMode] = useState<'scatter' | 'lineup'>('scatter');
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const el = desk.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mmToPx = size.w ? size.w / (size.w < 640 ? 300 : 470) : 0;
  const layout = mode === 'scatter' ? SCATTER : LINEUP;

  return (
    <MotionConfig reducedMotion="user">
      <section id="pocket" aria-labelledby="pocket-title" className="relative scroll-mt-4 overflow-hidden bg-ink px-5 py-20 text-paper sm:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1600px] gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
          <div className="lg:pt-6">
            <div className="[&_*]:!text-paper/70">
              <ChapterMark n="05" label="Pocket test" />
            </div>
            <h2 id="pocket-title" className="mt-5 max-w-[11ch] text-[clamp(2.6rem,5.4vw,4.8rem)] font-extrabold leading-[0.88] tracking-[-0.05em]">
              Lives where your phone lives.
            </h2>
            <p className="mt-5 max-w-sm text-paper/75">
              Move things around the desk. The phone and earbuds case are drawn from published specs; the diary is drawn at
              an illustrative size until CUMID confirms final dimensions.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <TactileButton variant="butter" onClick={() => { setMode((m) => (m === 'scatter' ? 'lineup' : 'scatter')); setNonce((n) => n + 1); }}>
                {mode === 'scatter' ? 'Line them up' : 'Toss them back'}
              </TactileButton>
            </div>

            <ul className="mt-10 space-y-3 text-sm">
              {ITEMS.map((it) => (
                <li key={it.id} className="flex gap-3">
                  <span
                    className={`mt-1 inline-block h-3 w-3 shrink-0 rounded-full ${it.verified ? 'bg-green' : 'border border-dashed border-butter'}`}
                    aria-hidden="true"
                  />
                  <span>
                    <span className="font-semibold">{it.label}</span>
                    <span className="block text-paper/60">{it.source}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-paper/50">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-green align-middle" /> published dimension
              <span className="ml-4 mr-1 inline-block h-2 w-2 rounded-full border border-dashed border-butter align-middle" /> illustrative
            </p>
          </div>

          {/* the desk */}
          <div className="relative">
            <div
              ref={desk}
              className="relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-green sm:aspect-[16/11]"
              style={{ backgroundImage: 'radial-gradient(120% 80% at 20% 10%, rgba(255,255,255,0.35), transparent 60%)' }}
            >
              <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-50" />
              {mode === 'lineup' && <div aria-hidden="true" className="absolute inset-x-[6%] top-[86%] h-px bg-ink/30" />}
              {mmToPx > 0 &&
                ITEMS.map((it) => {
                  const p = layout[it.id];
                  const w = it.w * mmToPx;
                  const h = it.h * mmToPx;
                  const lineupY = mode === 'lineup' ? size.h * 0.86 - h / 2 : p.y * size.h;
                  return (
                    <motion.div
                      key={`${it.id}-${nonce}`}
                      drag
                      dragConstraints={desk}
                      dragElastic={0.12}
                      dragMomentum={false}
                      whileDrag={{ scale: 1.04, zIndex: 20, cursor: 'grabbing' }}
                      initial={{ x: p.x * size.w - w / 2, y: lineupY - h / 2 - 30, rotate: p.r + 8, opacity: 0 }}
                      animate={{ x: p.x * size.w - w / 2, y: lineupY - h / 2, rotate: p.r, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 160, damping: 18 }}
                      className="absolute left-0 top-0 cursor-grab touch-none"
                      style={{ width: w, height: h }}
                      aria-label={it.label}
                      role="img"
                    >
                      <Thing id={it.id} coverSrc={cover.src} />
                      {mode === 'lineup' && (
                        <span className={`absolute left-1/2 top-full mt-3 w-max -translate-x-1/2 font-hand text-lg leading-none text-ink ${it.verified ? '' : 'italic'}`}>
                          {it.verified ? `${it.h} mm` : '≈ illustrative'}
                        </span>
                      )}
                    </motion.div>
                  );
                })}
            </div>
            <Note className="absolute -bottom-9 right-1 rotate-[-2deg] text-paper/70">drag anything ✋</Note>
          </div>
        </div>
        <p className="mx-auto mt-16 max-w-[1600px] text-xs text-paper/45">
          {PRODUCT.unconfirmedSpecsNote} Comparison is illustrative and not a calibrated fit guarantee for any pocket.
        </p>
      </section>
    </MotionConfig>
  );
}

function Thing({ id, coverSrc }: { id: ItemId; coverSrc: string }): ReactNode {
  switch (id) {
    case 'diary':
      return (
        <div className="relative h-full w-full">
          <img src={coverSrc} alt="" draggable={false} className="h-full w-full rounded-[3px] object-cover shadow-[4px_8px_14px_-4px_rgba(48,42,53,0.55)]" />
          <div className="absolute inset-x-[7%] -top-[3%] flex justify-between" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, i) => (
              <span key={i} className="h-[9%] w-[3%] min-h-2 rounded-full bg-gradient-to-b from-[#e8e6ee] to-[#8d8a96]" style={{ height: '0.6rem' }} />
            ))}
          </div>
          <span className="absolute inset-0 rounded-[3px] outline-2 outline-dashed outline-offset-4 outline-butter/90" aria-hidden="true" />
        </div>
      );
    case 'phone':
      return (
        <div className="h-full w-full rounded-[14%/7%] bg-[#1d1a21] p-[4%] shadow-[4px_10px_16px_-4px_rgba(0,0,0,0.5)]">
          <div className="relative h-full w-full overflow-hidden rounded-[11%/5.5%] bg-gradient-to-br from-[#5c4a7a] via-[#2f2d4f] to-[#151320]">
            <span className="absolute left-1/2 top-[2.5%] h-[3%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
            <span className="absolute bottom-[10%] left-[10%] font-display text-[clamp(10px,2.2vw,22px)] font-bold text-white/80">9:41</span>
          </div>
        </div>
      );
    case 'buds':
      return (
        <div className="relative h-full w-full rounded-[38%/48%] bg-gradient-to-b from-white to-[#e6e2ea] shadow-[3px_8px_12px_-4px_rgba(0,0,0,0.4)]">
          <span className="absolute inset-x-0 top-[34%] h-px bg-[#c9c4cf]" />
          <span className="absolute left-1/2 top-[60%] h-[6%] w-[6%] -translate-x-1/2 rounded-full bg-[#7fd18b]" />
        </div>
      );
    case 'keys':
      return (
        <svg viewBox="0 0 62 70" className="h-full w-full drop-shadow-[2px_6px_5px_rgba(0,0,0,0.35)]" aria-hidden="true">
          <circle cx="20" cy="16" r="12" fill="none" stroke="#b8b4bf" strokeWidth="3" />
          <g transform="rotate(18 22 26)">
            <rect x="18" y="24" width="12" height="12" rx="3" fill="#c9a24a" />
            <path d="M22 36h4v28l-2 3-2-3v-3h-3v-3h3v-3h-3v-3h3z" fill="#d9b558" />
          </g>
          <g transform="rotate(-20 16 26)">
            <circle cx="14" cy="30" r="7" fill="#a8a4b0" />
            <path d="M12 36h4v24h-2l-2-2v-3h-2v-3h2z" fill="#bdb9c4" />
          </g>
          <rect x="36" y="22" width="16" height="22" rx="5" fill="#f5c8d8" transform="rotate(24 44 33)" />
        </svg>
      );
  }
}
