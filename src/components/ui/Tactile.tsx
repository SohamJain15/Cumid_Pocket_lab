import { motion, useMotionValue, useSpring, type HTMLMotionProps } from 'framer-motion';
import { forwardRef, useRef, type ReactNode } from 'react';
import { useFinePointer } from '@/hooks/useMedia';

type Variant = 'ink' | 'paper' | 'ghost' | 'butter';

const styles: Record<Variant, string> = {
  ink: 'bg-ink text-paper shadow-[0_3px_0_0_#120f15] hover:bg-[#3b3442]',
  paper: 'bg-paper text-ink ring-1 ring-ink/80 shadow-[0_3px_0_0_#302a35]',
  butter: 'bg-butter text-ink ring-1 ring-ink/80 shadow-[0_3px_0_0_#302a35]',
  ghost: 'text-ink underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink',
};

interface Props extends HTMLMotionProps<'button'> {
  variant?: Variant;
  children: ReactNode;
}

/** Button that physically "presses" — drops onto its own shadow. */
export const TactileButton = forwardRef<HTMLButtonElement, Props>(function TactileButton(
  { variant = 'ink', className = '', children, ...rest },
  ref,
) {
  const pressable = variant !== 'ghost';
  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={pressable ? { y: 3, boxShadow: '0 0px 0 0 #302a35' } : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 700, damping: 28 }}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 font-sans text-[15px] font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
});

/** Pulls its child toward the cursor on desktop. Inert on touch devices. */
export function Magnetic({ children, strength = 0.28 }: { children: ReactNode; strength?: number }) {
  const fine = useFinePointer();
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  if (!fine) return <span className="inline-flex">{children}</span>;
  return (
    <motion.span
      ref={ref}
      className="inline-flex"
      style={{ x, y }}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
