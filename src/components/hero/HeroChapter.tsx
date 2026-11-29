import { motion } from 'framer-motion';
import { COVERS } from '@/data/covers';
import { PRODUCT } from '@/data/product';
import { formatINR } from '@/lib/pricing';
import { useLab } from '@/store/useLab';
import { Magnetic, TactileButton } from '@/components/ui/Tactile';
import { ChapterMark } from '@/components/ui/Paper';

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.6, ease: [0.2, 0.7, 0.2, 1] as const } }),
};

export function HeroChapter() {
  const isOpen = useLab((s) => s.isOpen);
  const toggleOpen = useLab((s) => s.toggleOpen);

  return (
    <section id="top" aria-labelledby="hero-title" className="relative flex min-h-[auto] flex-col justify-center px-5 pb-16 pt-10 sm:px-10 lg:min-h-[calc(100svh-3.5rem)] lg:py-16">
      <motion.div initial="hidden" animate="show" className="max-w-[36rem]">
        <motion.div variants={rise} custom={0}>
          <ChapterMark n="00" label="The diary studio" />
        </motion.div>

        <motion.h1
          id="hero-title"
          variants={rise}
          custom={1}
          className="mt-6 text-[clamp(3rem,7.2vw,6.4rem)] font-extrabold leading-[0.86] tracking-[-0.055em]"
        >
          Your thoughts,
          <span className="relative mt-1 block w-max">
            pocket&#8209;sized.
            <svg aria-hidden="true" viewBox="0 0 300 20" className="absolute -bottom-3 left-1 w-[96%] text-[#9b7fd0]" fill="none" preserveAspectRatio="none">
              <path d="M2 14 C 60 4, 120 18, 180 8 S 270 6, 298 12" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </motion.h1>

        <motion.p variants={rise} custom={2} className="mt-9 font-hand text-[1.7rem] leading-tight text-ink/85">
          Small enough to carry. Personal enough to keep.
        </motion.p>

        <motion.p variants={rise} custom={3} className="mt-4 max-w-[30rem] text-[16px] leading-relaxed text-ink/75">
          A square, top-spiral CUMID diary with {COVERS.length} covers that each have a mood. Turn it, flip it open, write
          your name on the first page — then send your pick to CUMID on WhatsApp.
        </motion.p>

        <motion.div variants={rise} custom={4} className="mt-8 flex flex-wrap items-center gap-3">
          <Magnetic>
            <TactileButton variant="butter" onClick={() => document.getElementById('covers')?.scrollIntoView({ behavior: 'smooth' })}>
              Explore {COVERS.length} covers <span aria-hidden="true">↓</span>
            </TactileButton>
          </Magnetic>
          <TactileButton variant="ghost" onClick={toggleOpen} aria-pressed={isOpen}>
            {isOpen ? 'Close it again' : 'Peek inside'}
          </TactileButton>
        </motion.div>

        <motion.dl variants={rise} custom={5} className="mt-12 flex gap-8 border-t border-dashed border-ink/25 pt-5 text-sm">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/55">Diary</dt>
            <dd className="mt-1 font-display text-2xl font-bold">
              {formatINR(PRODUCT.unitPrice)} <s className="text-base font-medium text-ink/40">{formatINR(PRODUCT.mrp)}</s>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/55">Shipping</dt>
            <dd className="mt-1 font-display text-2xl font-bold">{formatINR(PRODUCT.shippingPerOrder)}<span className="text-base font-medium text-ink/50"> /order</span></dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/55">Binding</dt>
            <dd className="mt-1 font-display text-2xl font-bold">Top spiral</dd>
          </div>
        </motion.dl>
      </motion.div>

    </section>
  );
}
