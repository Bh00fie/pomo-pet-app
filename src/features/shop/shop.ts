/**
 * Points: what you get for selling an animal, and what things cost. The user agreed these rules on
 * 26 December 2026.
 *
 * - An animal sells for what it is worth (`pet/value.ts`): a small fish 1, a shark 10, and three
 *   times as much each time it has merged.
 * - A new kind of animal costs ten times what a Fry of it is worth.
 * - An unwell animal cannot be sold, or selling would dodge the penalty for leaving early.
 * - Selling never makes the tank smaller. The size counts everything you ever hatched (`earned`).
 *
 * Pure: no React, no store. Every function says what would happen and changes nothing.
 */
import { SHOP } from '@/config';
import { getSpecies, type Fish, type SpeciesId } from '@/features/pet/model';
import { fishValue } from '@/features/pet/value';
import type { Cell } from '@/features/tank/plan';
import { cellKey, getThing, withSpare, type Decor, type SpareThings, type ThingId } from '@/features/tank/things';

export function speciesPrice(id: SpeciesId): number {
  return getSpecies(id).value * SHOP.speciesPriceFactor;
}

export type SaleProblem = 'not-found' | 'unwell';
export type SaleResult = { ok: true; sold: Fish; value: number; fish: Fish[]; points: number } | { ok: false; reason: SaleProblem };

export function evaluateSale(fish: readonly Fish[], points: number, id: string): SaleResult {
  const sold = fish.find((f) => f.id === id);
  if (!sold) return { ok: false, reason: 'not-found' };
  if (sold.health === 'sick') return { ok: false, reason: 'unwell' };
  const value = fishValue(sold);
  return { ok: true, sold, value, fish: fish.filter((f) => f.id !== id), points: points + value };
}

/** `missing` is how many more points it takes. */
export type PurchaseProblem = { ok: false; reason: 'too-dear'; missing: number } | { ok: false; reason: 'already-yours' | 'no-square' };
export type SpeciesPurchase = { ok: true; points: number; unlocked: SpeciesId[] } | PurchaseProblem;

export function evaluateSpeciesPurchase(unlocked: readonly SpeciesId[], points: number, id: SpeciesId): SpeciesPurchase {
  if (unlocked.includes(id)) return { ok: false, reason: 'already-yours' };
  const price = speciesPrice(id);
  if (points < price) return { ok: false, reason: 'too-dear', missing: price - points };
  return { ok: true, points: points - price, unlocked: [...unlocked, id] };
}

export interface Floor {
  cells: readonly Cell[];
  decor: Decor;
  spare: SpareThings;
}
export type ThingPurchase = { ok: true; points: number; decor: Decor; spare: SpareThings } | PurchaseProblem;

/** What placing one costs: nothing when you already have one that stands nowhere. */
export function thingCost(spare: SpareThings, id: ThingId): number {
  return (spare[id] ?? 0) > 0 ? 0 : getThing(id).price;
}

/** Buys a thing and puts it on a square, in one step. What stood there goes to the spares. */
export function evaluateThingPurchase(floor: Floor, points: number, id: ThingId, cell: Cell): ThingPurchase {
  const key = cellKey(cell);
  if (!floor.cells.some((c) => cellKey(c) === key)) return { ok: false, reason: 'no-square' };
  const before = floor.decor[key];
  if (before === id) return { ok: false, reason: 'already-yours' };
  const cost = thingCost(floor.spare, id);
  if (points < cost) return { ok: false, reason: 'too-dear', missing: cost - points };
  let spare = floor.spare;
  if (cost === 0) spare = withSpare(spare, id, -1);
  if (before) spare = withSpare(spare, before, 1);
  return { ok: true, points: points - cost, decor: { ...floor.decor, [key]: id }, spare };
}

/** Taking a square out of the tank gives you back the thing that stood on it. */
export function clearSquare(floor: Pick<Floor, 'decor' | 'spare'>, cell: Cell): Pick<Floor, 'decor' | 'spare'> {
  const { [cellKey(cell)]: thing, ...decor } = floor.decor;
  return thing ? { decor, spare: withSpare(floor.spare, thing, 1) } : { decor: floor.decor, spare: floor.spare };
}
