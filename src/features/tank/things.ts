/**
 * What you can buy for the floor of the tank. A thing stands on one square and replaces whatever
 * grows there by itself. How it looks lives with the 3D tank (`web/tank.js`), under the same id.
 *
 * Pure data, no imports from React or three.js.
 */
import { SHOP } from '@/config';
import type { Cell } from './plan';

export type ThingId = 'coral' | 'amber' | 'tall' | 'weed' | 'star' | 'pot';

export interface Thing {
  id: ThingId;
  name: string;
  price: number;
}

const NAMES: Record<ThingId, string> = {
  coral: 'Red coral',
  amber: 'Amber coral',
  tall: 'Tall plant',
  weed: 'Short plant',
  star: 'Starfish',
  pot: 'Clay cave',
};

/** In shop order. */
export const THINGS: readonly Thing[] = (Object.keys(NAMES) as ThingId[]).map((id) => ({ id, name: NAMES[id], price: SHOP.thingPrice[id] }));

export function getThing(id: ThingId): Thing {
  return THINGS.find((t) => t.id === id)!;
}

/** Which thing stands on which square, keyed by `cellKey`. */
export type Decor = Readonly<Record<string, ThingId>>;
/** Things you own that stand nowhere: you put something else there, or took the square away. */
export type SpareThings = Readonly<Partial<Record<ThingId, number>>>;

export const cellKey = (cell: Cell): string => `${cell[0]},${cell[1]}`;

export function withSpare(spare: SpareThings, id: ThingId, change: 1 | -1): SpareThings {
  const { [id]: had = 0, ...rest } = spare;
  const count = had + change;
  return count > 0 ? { ...rest, [id]: count } : rest;
}
