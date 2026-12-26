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

export interface TankAnimal {
  id: string;
  /** Species id. The tank draws the animal registered under it. */
  kind: string;
  age: StageId;
  /** Read out by VoiceOver. */
  name: string;
  sick: boolean;
}

export interface TankWant {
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
  /** Turn all the way round once when the tank first appears. */
  tour: boolean;
}

export type TankMessage =
  | { type: 'ready' }
  /** `id` is null when the tap missed every animal. */
  | { type: 'animal'; id: string | null }
  | { type: 'square'; cell: Cell }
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
  const { type, id, cell, reason } = m as Record<string, unknown>;
  if (type === 'ready' || type === 'lost') return { type };
  if (type === 'animal' && (id === null || typeof id === 'string')) return { type, id };
  if (type === 'square' && Array.isArray(cell) && cell.length === 2 && cell.every(Number.isInteger)) {
    return { type, cell: [cell[0], cell[1]] };
  }
  if (type === 'failed') return { type, reason: String(reason) };
  return null;
}
