import { AnimatePresence, motion } from 'framer-motion';
import { create } from 'zustand';

interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

interface ToastState {
  toasts: Toast[];
  push: (text: string, action?: Toast['action']) => void;
  dismiss: (id: number) => void;
}

let next = 1;

/**
 * Tiny toast queue. It's a module store, so any island (studio, order slip) can
 * call `toast()` and the one <Toaster> in the studio island shows it.
 */
export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (text, action) => {
    const id = next++;
    // keep at most two on screen; a new message replaces the oldest
    set((s) => ({ toasts: [...s.toasts.slice(-1), { id, text, action }] }));
    window.setTimeout(() => get().dismiss(id), action ? 7000 : 2800);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (text: string, action?: Toast['action']) => useToasts.getState().push(text, action);

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[65] flex flex-col items-center gap-2 px-4 sm:bottom-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.9, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="pointer-events-auto flex max-w-[min(92vw,26rem)] items-center gap-3 rounded-[12px] bg-ink py-2.5 pl-4 pr-2.5 text-[14px] font-medium text-paper shadow-[0_14px_30px_-12px_rgba(18,15,21,0.7)]"
            role="status"
          >
            <span className="text-butter" aria-hidden="true">
              ✦
            </span>
            <span className="min-w-0 flex-1">{t.text}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
                className="rounded-[8px] bg-butter px-3 py-1.5 text-[13px] font-semibold text-ink focus-visible:outline-2 focus-visible:outline-paper"
              >
                {t.action.label}
              </button>
            )}
            {!t.action && (
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="grid h-7 w-7 place-items-center rounded-full text-paper/60 hover:text-paper">
                ×
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
