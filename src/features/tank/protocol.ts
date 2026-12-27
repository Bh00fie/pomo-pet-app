/**
 * What the app and the 3D tank say to each other. The tank runs in a web view, so everything is
 * plain data that survives being turned into text.
 *
 * The app always sends the whole picture of what it wants (`TankWant`), never a step such as "add a
 * fish". A lost or repeated message then does no harm, and a tank that had to restart gets
 * everything back with the next message.
 */
import type { StageId } from '@/config';
import type { Cell } from './plan';
import type { Decor } from './things';

export interface TankAnimal {
  id: string;
  /** Species id. The tank draws the animal registered under it. */
  kind: string;
  age: StageId;
  /** Read out by VoiceOver. */
  name: string;
  sick: boolean;
}

export interface TankHatch {
  /** The id its animal will have. */
  id: string;
  kind: string;
  age: StageId;
  /** False while you still have to warm it, true once it is open. */
  open: boolean;
}

export interface TankWant {
  /** The part of the screen that is free, from 0 (the top) to 1 (the bottom). For the tank: under the
   *  clock and above the buttons, or above the panel of My aquarium. For the egg: under its words. `left` and `right` are
   *  shares of the width, and the whole width when they are not there. */
  room: { top: number; bottom: number; left?: number; right?: number };
  /** The egg to open, or the animal that just came out of it. It takes the whole screen, and the
   *  tank waits behind it. */
  hatch: TankHatch | null;
  /** What you bought, and on which square it stands. */
  decor: Decor;
  /** Mark the squares of the tank, to choose where something goes. Used together with `edit`. */
  place: boolean;
  cells: readonly Cell[];
  animals: TankAnimal[];
  /** Show the dashed squares, and report taps as squares instead of animals. */
  edit: boolean;
  night: boolean;
  /** An egg lies on the sand. `rock` makes it move, near the end of a session. */
  egg: boolean;
  rock: boolean;
  /** 1, or less for people who asked for less motion. */
  motion: number;
  /** Stop drawing, because nobody can see it. */
  paused: boolean;
  /** Animals with a ring round them. */
  picked: string[];
  /** The animal that is hatching now, if any. */
  fresh: string | null;
  /** The animal that three others are merging into now, if any. */
  merged: { id: string; from: string[] } | null;
  /** Drift slowly into place when the tank first appears, which also shows that it can turn. */
  tour: boolean;
}

export type TankMessage =
  | { type: 'ready' }
  /** `id` is null when the tap missed every animal. */
  | { type: 'animal'; id: string | null }
  | { type: 'square'; cell: Cell }
  /** The egg got warmer. `step` goes from 1 to 5. */
  | { type: 'warm'; step: number }
  /** The egg broke open. */
  | { type: 'hatched'; id: string }
  /** The phone took the drawing memory back. The view starts again by itself. */
  | { type: 'lost' }
  /** It cannot draw at all here. */
  | { type: 'failed'; reason: string };

/** Returns null for anything that is not one of ours. */
export function readMessage(text: string): TankMessage | null {
  let m: unknown;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof m !== 'object' || m === null) return null;
  const { type, id, cell, reason, step } = m as Record<string, unknown>;
  if (type === 'ready' || type === 'lost') return { type };
  if (type === 'animal' && (id === null || typeof id === 'string')) return { type, id };
  if (type === 'square' && Array.isArray(cell) && cell.length === 2 && cell.every(Number.isInteger)) {
    return { type, cell: [cell[0], cell[1]] };
  }
  if (type === 'warm' && typeof step === 'number') return { type, step };
  if (type === 'hatched' && typeof id === 'string') return { type, id };
  if (type === 'failed') return { type, reason: String(reason) };
  return null;
}
