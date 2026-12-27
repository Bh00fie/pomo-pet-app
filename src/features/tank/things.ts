/**
 * What you can buy for the floor of the tank. A thing stands on one square and replaces whatever
 * was there by itself. How it looks lives with the 3D tank (`web/things.js`), under the same id.
 *
 * Half of them come from the reef and half sank: a living room fell off a boat long ago. The first
 * six ids are older than their names, and stay because people have them saved.
 *
 * Pure data, no imports from React or three.js.
 */
import { SHOP } from '@/config';
import type { Cell } from './plan';

export type ReefId = 'coral' | 'amber' | 'tall' | 'weed' | 'star' | 'pot';
export type SunkId = 'cup' | 'horn' | 'bottle' | 'boot' | 'record' | 'teapot';
export type ThingId = ReefId | SunkId;

export interface Thing {
  id: ThingId;
  name: string;
  price: number;
}

const REEF: Record<ReefId, string> = {
  coral: 'Staghorn coral',
  amber: 'Brain coral',
  tall: 'Kelp',
  weed: 'Broad leaf',
  star: 'Starfish',
  pot: 'Sunken jar',
};
const SUNK: Record<SunkId, string> = {
  cup: 'Teacup coral',
  horn: 'Gramophone',
  bottle: 'Kelp in a bottle',
  boot: 'Plant in a boot',
  record: 'Star on a record',
  teapot: 'Teapot',
};
const inOrder = <Id extends ThingId>(names: Record<Id, string>): Thing[] =>
  (Object.keys(names) as Id[]).map((id) => ({ id, name: names[id], price: SHOP.thingPrice[id] }));

/** The two groups of the shop, each in its own order. */
export const THING_GROUPS: readonly { title: string; things: readonly Thing[] }[] = [
  { title: 'From the reef', things: inOrder(REEF) },
  { title: 'Things that sank', things: inOrder(SUNK) },
];
/** All of them in shop order, which is also their order in `assets/things.webp`. */
export const THINGS: readonly Thing[] = THING_GROUPS.flatMap((group) => group.things);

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
