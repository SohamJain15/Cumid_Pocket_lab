export interface Cover {
  /** Stable id = slug of the original filename in assets/cover */
  id: string;
  /** Display name (formatted from the filename) */
  name: string;
  /** Original filename in assets/cover — source of truth */
  sourceFile: string;
  /** Public URL of the copied artwork */
  src: string;
  /** Dominant background tone, used for UI accents around the cover */
  tone: string;
  /** Ink colour that reads well on `tone` */
  ink: string;
}

export type HandwritingId = 'caveat' | 'gochi' | 'homemade' | 'reenie';

export interface Handwriting {
  id: HandwritingId;
  label: string;
  family: string;
  /** Canvas size multiplier — handwriting faces have very different x-heights */
  scale: number;
}

export type StampShape = 'rect' | 'circle' | 'oval' | 'badge';

export interface StampDesign {
  id: string;
  label: string;
  /** Small line of text around/under the main label */
  sub: string;
  shape: StampShape;
}

export interface InkColour {
  id: string;
  label: string;
  hex: string;
}

export interface StampImpression {
  stampId: string;
  inkId: string;
  /** Position on the page, 0..1 */
  x: number;
  y: number;
  /** Rotation in radians */
  rot: number;
  /** Seed for the ink grain so the impression is stable across redraws */
  seed: number;
}

/** One freehand stroke on the first page. Points are page units (0..1), stored as flat x,y pairs. */
export interface DoodleStroke {
  inkId: string;
  /** Line width as a fraction of the page width */
  size: number;
  /** Eraser strokes remove doodle ink only, never the printed page */
  erase: boolean;
  pts: number[];
}

export type DoodleTool = 'pen' | 'eraser';
