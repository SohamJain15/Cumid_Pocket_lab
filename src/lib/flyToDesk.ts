import { prefersReducedMotion } from '@/lib/env';

/**
 * Flies a copy of a cover image from where it was tapped onto the 3D diary,
 * so it's obvious the choice went "onto the desk". Pure DOM + Web Animations:
 * no React state, removed as soon as it lands. Does nothing with reduced motion.
 */
export function flyToDesk(from: HTMLElement, src: string) {
  if (prefersReducedMotion() || typeof document === 'undefined') return;
  const target = document.querySelector<HTMLElement>('[data-diary-target]');
  if (!target || !('animate' in HTMLElement.prototype)) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  // the stage must be on screen (it is sticky, but be safe)
  if (b.bottom < 0 || b.top > window.innerHeight) return;

  const size = Math.min(b.width, b.height) * 0.6;
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  Object.assign(img.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    zIndex: '55',
    pointerEvents: 'none',
    borderRadius: '4px',
    boxShadow: '0 18px 40px -12px rgba(48,42,53,0.55)',
    objectFit: 'cover',
    transformOrigin: '0 0',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(img);

  const dx = b.left + (b.width - size) / 2 - a.left;
  const dy = b.top + (b.height - size) / 2 - a.top;
  const s = size / a.width;
  // arc up and over, shrinking into the diary
  const anim = img.animate(
    [
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(${(1 + s) / 2}) rotate(-8deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s * 0.92}) rotate(3deg)`, opacity: 1, offset: 0.82 },
      { transform: `translate(${dx}px, ${dy + 6}px) scale(${s * 0.8}) rotate(4deg)`, opacity: 0 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.3, 0.6, 0.2, 1)' },
  );
  anim.onfinish = anim.oncancel = () => img.remove();
}
