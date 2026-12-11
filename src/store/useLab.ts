import { create } from 'zustand';
import { COVERS, DEFAULT_COVER_ID } from '@/data/covers';
import { INKS, STAMPS } from '@/data/stamps';
import { clampQty } from '@/lib/pricing';
import { clampStamp } from '@/lib/pageArt';
import type { HandwritingId, StampImpression } from '@/types';

/**
 * Central application state. Every React island (studio, pocket test, checkout)
 * reads from this one store (module singleton) — never duplicate these values.
 */
export interface LabState {
  coverId: string;
  /** Increments on every cover change — lets the 3D diary play a swap flourish */
  coverNonce: number;
  isOpen: boolean;
  dedicationName: string;
  handwriting: HandwritingId;
  activeStampId: string;
  activeInkId: string;
  impression: StampImpression | null;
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
  setQty: (q: number) => void;
  setCustomerName: (n: string) => void;
  setPinCode: (p: string) => void;
  doSpin: () => void;
}

export const MAX_NAME = 22;

export const useLab = create<LabState>((set, get) => ({
  coverId: DEFAULT_COVER_ID,
  coverNonce: 0,
  isOpen: false,
  dedicationName: '',
  handwriting: 'caveat',
  activeStampId: STAMPS[0]!.id,
  activeInkId: INKS[0]!.id,
  impression: null,
  qty: 1,
  customerName: '',
  pinCode: '',
  spin: 0,

  setCover: (id) => set((s) => (s.coverId === id ? s : { coverId: id, coverNonce: s.coverNonce + 1 })),
  shuffleCover: () => {
    const others = COVERS.filter((c) => c.id !== get().coverId);
    get().setCover(others[Math.floor(Math.random() * others.length)]!.id);
  },
  setOpen: (isOpen) => set({ isOpen }),
  toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),
  setDedicationName: (n) => set({ dedicationName: n.replace(/[\r\n]/g, '').slice(0, MAX_NAME) }),
  setHandwriting: (handwriting) => set({ handwriting }),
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
    })),
  setActiveStamp: (activeStampId) => set({ activeStampId }),
  clearStamp: () => set({ impression: null }),
  setQty: (q) => set({ qty: clampQty(q) }),
  setCustomerName: (customerName) => set({ customerName: customerName.slice(0, 40) }),
  setPinCode: (p) => set({ pinCode: p.replace(/\D/g, '').slice(0, 6) }),
  doSpin: () => set((s) => ({ spin: s.spin + 1 })),
}));
