import { useMemo } from 'react';
import { create } from 'zustand';
import { COVERS, DEFAULT_COVER_ID } from '@/data/covers';
import { INKS, PEN_INKS, PEN_SIZES, STAMPS, type PenSize } from '@/data/stamps';
import { clampQty } from '@/lib/pricing';
import { clampStamp } from '@/lib/pageArt';
import type { DoodleStroke, DoodleTool, HandwritingId, StampImpression } from '@/types';

/** Undo history is capped so a long doodle session can't grow without limit */
const MAX_STROKES = 400;

/**
 * Central application state. Every React island (studio, pocket test, checkout)
 * reads from this one store (module singleton) — never duplicate these values.
 */
export interface LabState {
  coverId: string;
  /** Increments on every cover change — lets the 3D diary play a swap flourish */
  coverNonce: number;
  /** True once the visitor has picked a cover themselves (for the progress bar) */
  coverChosen: boolean;
  isOpen: boolean;
  dedicationName: string;
  handwriting: HandwritingId;
  activeStampId: string;
  activeInkId: string;
  impression: StampImpression | null;
  /** Increments each time a stamp lands — the 3D diary jolts with the hit */
  bump: number;

  /** Finished doodle strokes, oldest first (undo pops the last one) */
  doodle: DoodleStroke[];
  /** The stroke being drawn right now, if any */
  draft: DoodleStroke | null;
  tool: DoodleTool;
  penInkId: string;
  penSize: PenSize;

  qty: number;
  customerName: string;
  pinCode: string;
  /** Easter egg trigger counter */
  spin: number;

  setCover: (id: string) => void;
  shuffleCover: () => void;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  setDedicationName: (name: string) => void;
  setHandwriting: (h: HandwritingId) => void;
  setActiveStamp: (id: string) => void;
  setActiveInk: (id: string) => void;
  pressStamp: (x: number, y: number, rot?: number) => void;
  clearStamp: () => void;

  setTool: (t: DoodleTool) => void;
  setPenInk: (id: string) => void;
  setPenSize: (s: PenSize) => void;
  beginStroke: (x: number, y: number) => void;
  extendStroke: (pts: number[]) => void;
  endStroke: () => void;
  /** Adds ready-made strokes in one go (used by "Surprise doodle") */
  addStrokes: (strokes: DoodleStroke[]) => void;
  setDraft: (d: DoodleStroke | null) => void;
  undoStroke: () => void;
  clearDoodle: () => void;

  setQty: (q: number) => void;
  setCustomerName: (n: string) => void;
  setPinCode: (p: string) => void;
  doSpin: () => void;
}

export const MAX_NAME = 22;

export const useLab = create<LabState>((set, get) => ({
  coverId: DEFAULT_COVER_ID,
  coverNonce: 0,
  coverChosen: false,
  isOpen: false,
  dedicationName: '',
  handwriting: 'caveat',
  activeStampId: STAMPS[0]!.id,
  activeInkId: INKS[0]!.id,
  impression: null,
  bump: 0,

  doodle: [],
  draft: null,
  tool: 'pen',
  penInkId: PEN_INKS[0]!.id,
  penSize: 'fine',

  qty: 1,
  customerName: '',
  pinCode: '',
  spin: 0,

  // a new cover closes the diary, so you actually see the new cover (it's hidden behind the page when open)
  setCover: (id) =>
    set((s) => (s.coverId === id ? { coverChosen: true } : { coverId: id, coverNonce: s.coverNonce + 1, coverChosen: true, isOpen: false })),
  shuffleCover: () => {
    const others = COVERS.filter((c) => c.id !== get().coverId);
    get().setCover(others[Math.floor(Math.random() * others.length)]!.id);
  },
  setOpen: (isOpen) => set((s) => (s.isOpen === isOpen ? s : { isOpen })),
  toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),
  setDedicationName: (n) => set({ dedicationName: n.replace(/[\r\n]/g, '').slice(0, MAX_NAME) }),
  setHandwriting: (handwriting) => set({ handwriting }),
  setActiveStamp: (activeStampId) => set({ activeStampId }),
  setActiveInk: (activeInkId) =>
    set((s) => ({
      activeInkId,
      // re-ink an existing impression so the preview stays in sync
      impression: s.impression ? { ...s.impression, inkId: activeInkId } : null,
    })),
  pressStamp: (x, y, rot = (Math.random() - 0.5) * 0.35) =>
    set((s) => ({
      impression: {
        stampId: s.activeStampId,
        inkId: s.activeInkId,
        ...clampStamp(s.activeStampId, x, y, rot),
        rot,
        seed: Math.floor(Math.random() * 1e6),
      },
      bump: s.bump + 1,
    })),
  clearStamp: () => set({ impression: null }),

  setTool: (tool) => set({ tool }),
  setPenInk: (penInkId) => set({ penInkId, tool: 'pen' }),
  setPenSize: (penSize) => set({ penSize }),
  beginStroke: (x, y) =>
    set((s) => ({
      draft: {
        inkId: s.penInkId,
        // the eraser is always chunkier than the pen so it's quick to use
        size: s.tool === 'eraser' ? PEN_SIZES.bold * 2.2 : PEN_SIZES[s.penSize],
        erase: s.tool === 'eraser',
        pts: [x, y],
      },
    })),
  extendStroke: (pts) => set((s) => (s.draft ? { draft: { ...s.draft, pts: s.draft.pts.concat(pts) } } : s)),
  endStroke: () =>
    set((s) => {
      if (!s.draft) return s;
      // an eraser stroke on an empty page does nothing — don't put it in the undo history
      if (s.draft.erase && s.doodle.length === 0) return { draft: null };
      return { draft: null, doodle: [...s.doodle, s.draft].slice(-MAX_STROKES) };
    }),
  addStrokes: (strokes) => set((s) => ({ doodle: [...s.doodle, ...strokes].slice(-MAX_STROKES) })),
  setDraft: (draft) => set({ draft }),
  undoStroke: () => set((s) => ({ doodle: s.doodle.slice(0, -1) })),
  clearDoodle: () => set({ doodle: [], draft: null }),

  setQty: (q) => set({ qty: clampQty(q) }),
  setCustomerName: (customerName) => set({ customerName: customerName.slice(0, 40) }),
  setPinCode: (p) => set({ pinCode: p.replace(/\D/g, '').slice(0, 6) }),
  doSpin: () => set((s) => ({ spin: s.spin + 1 })),
}));

/** Doodle strokes including the one being drawn — what the page should show right now. */
export function usePageStrokes(): DoodleStroke[] {
  const doodle = useLab((s) => s.doodle);
  const draft = useLab((s) => s.draft);
  return useMemo(() => (draft ? [...doodle, draft] : doodle), [doodle, draft]);
}
