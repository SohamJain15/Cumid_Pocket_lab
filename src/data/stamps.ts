import type { Handwriting, InkColour, StampDesign } from '@/types';

/** Digital-only stamp designs. These are preview concepts, not a CUMID service. */
export const STAMPS: StampDesign[] = [
  { id: 'overthinker', label: 'Certified Overthinker', sub: 'since forever', shape: 'badge' },
  { id: 'kal-se-pakka', label: 'Kal Se Pakka', sub: 'promise*', shape: 'oval' },
  { id: 'confidential', label: 'Confidential', sub: 'do not read', shape: 'rect' },
  { id: 'private', label: 'Private Thoughts', sub: 'keep out', shape: 'circle' },
];

export const INKS: InkColour[] = [
  { id: 'ink', label: 'Ink blue', hex: '#2B3A8C' },
  { id: 'rubber', label: 'Rubber red', hex: '#C8372D' },
  { id: 'lilac', label: 'Lilac', hex: '#7A4FB8' },
  { id: 'moss', label: 'Moss', hex: '#3E6B3A' },
];

/** Gel-pen colours for the doodle pen */
export const PEN_INKS: InkColour[] = [
  { id: 'navy', label: 'Navy gel', hex: '#2B2A5E' },
  { id: 'red', label: 'Red gel', hex: '#C8372D' },
  { id: 'lilac', label: 'Lilac gel', hex: '#7A4FB8' },
];

/** Pen nib widths, as a fraction of the page width */
export const PEN_SIZES = { fine: 0.0065, bold: 0.016 } as const;
export type PenSize = keyof typeof PEN_SIZES;

export const HANDWRITINGS: Handwriting[] = [
  { id: 'caveat', label: 'Quick notes', family: 'Caveat', scale: 1 },
  { id: 'gochi', label: 'Round & happy', family: 'Gochi Hand', scale: 0.82 },
  { id: 'homemade', label: 'Fancy loops', family: 'Homemade Apple', scale: 0.6 },
  { id: 'reenie', label: 'Scribbled', family: 'Reenie Beanie', scale: 1.08 },
];

export const getStamp = (id: string) => STAMPS.find((s) => s.id === id) ?? STAMPS[0]!;
export const getInk = (id: string) => INKS.find((i) => i.id === id) ?? INKS[0]!;
export const getHandwriting = (id: string) => HANDWRITINGS.find((h) => h.id === id) ?? HANDWRITINGS[0]!;
export const getPenInk = (id: string) => PEN_INKS.find((i) => i.id === id) ?? PEN_INKS[0]!;
