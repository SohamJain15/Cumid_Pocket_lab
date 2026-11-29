import type { CSSProperties, ReactNode } from 'react';

/** A strip of washi tape. Purely decorative. */
export function Tape({ className = '', color = 'rgba(246,230,169,0.82)', style }: { className?: string; color?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      className={`tape pointer-events-none absolute block h-6 w-20 ${className}`}
      style={{ background: color, ...style }}
    />
  );
}

/** Handwritten margin note. */
export function Note({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-hand text-[1.35rem] leading-none text-ink/80 ${className}`}>{children}</span>;
}

/** Hand-drawn arrow. `d` lets each placement have its own curve. */
export function Arrow({ className = '', d = 'M4 30 C 30 4, 70 4, 96 26', flip = false }: { className?: string; d?: string; flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" className={className} style={flip ? { transform: 'scaleX(-1)' } : undefined} fill="none">
      <path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M86 18 L97 27 L84 32" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Loose ink circle drawn around a selected item. */
export function InkCircle({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className} fill="none" preserveAspectRatio="none">
      <path
        d="M104 8 C 160 6, 194 46, 192 100 C 190 158, 150 194, 98 192 C 42 190, 8 152, 10 98 C 12 46, 50 12, 112 14"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        pathLength={1}
        className="ink-draw"
      />
    </svg>
  );
}

export function ChapterMark({ n, label }: { n: string; label: string }) {
  return (
    <p className="flex items-baseline gap-3 font-sans text-[12px] font-semibold uppercase tracking-[0.22em] text-ink/70">
      <span className="font-display text-[15px] tracking-normal text-ink">{n}</span>
      <span className="h-px w-8 translate-y-[-3px] bg-ink/40" />
      {label}
    </p>
  );
}
