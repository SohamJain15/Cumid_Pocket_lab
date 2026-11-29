/**
 * Proportions of the procedural diary, in scene units (cover width = 1).
 * These are VISUAL proportions only — CUMID has not published exact dimensions.
 * Keep the page texture (pageArt.ts) and the 3D geometry in sync through here.
 */
export const DIARY = {
  size: 1,
  coverT: 0.012,
  backT: 0.014,
  blockT: 0.07,
  /** Paper block is a hair smaller than the boards */
  blockInset: 0.012,
  /** Number of wire loops pairs across the top edge */
  loops: 13,
  /** Side margin before the first loop (as a fraction of size) */
  loopMargin: 0.09,
  wireRadius: 0.0042,
  /** Distance between the two wires in one twin loop */
  twinGap: 0.011,
};

/** Total stack thickness, back outer face → front outer face */
export const STACK_T = DIARY.backT + DIARY.blockT + DIARY.coverT;
/** Ring radius encloses the stack plus some air */
export const RING_R = STACK_T / 2 + 0.024;
/** Z layout (stack centred on z = 0, front faces +Z) */
export const Z = {
  backCenter: -STACK_T / 2 + DIARY.backT / 2,
  blockCenter: -STACK_T / 2 + DIARY.backT + DIARY.blockT / 2,
  pageFront: STACK_T / 2 - DIARY.coverT,
  coverCenter: STACK_T / 2 - DIARY.coverT / 2,
  coverFront: STACK_T / 2,
};

/** Where the (circular) wire crosses a layer at depth dz: distance from the top edge */
export const holeFromTop = (dz: number) => Math.sqrt(Math.max(0, RING_R * RING_R - dz * dz));

/** Hole centre distance from the top edge on the first page */
export const HOLE_FROM_TOP = holeFromTop(Z.pageFront);

/** x positions (scene units, centred) of each loop */
export function loopXs(): number[] {
  const { size, loops, loopMargin } = DIARY;
  const span = size * (1 - loopMargin * 2);
  return Array.from({ length: loops }, (_, i) => -size / 2 + size * loopMargin + (span * i) / (loops - 1));
}
