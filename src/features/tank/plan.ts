/**
 * The shape of the tank. A tank is a list of floor squares, with glass only round the outside, so
 * any joined shape works: a box, an L, an S, a ring. New squares go on the outside and everything
 * already in the tank stays where it is.
 *
 * Pure: no React, no three.js. The 3D tank reads `insideGrid` from here so the two always agree on
 * where the edge is.
 */
export type Cell = readonly [number, number];

/** What a new tank looks like: three squares wide and two deep. */
export const STARTER_CELLS: readonly Cell[] = [
  [0, 0], [1, 0], [2, 0],
  [0, 1], [1, 1], [2, 1],
];

export const MIN_SQUARES = 2;
export const MAX_SQUARES = 20;
/** The tank can reach over a 7 by 7 floor, which is as much as fits on a phone. */
const GRID = { left: -2, right: 4, back: -1, front: 5 } as const;

export function insideGrid(i: number, j: number): boolean {
  return i >= GRID.left && i <= GRID.right && j >= GRID.back && j <= GRID.front;
}

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const touches = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/** True when you can get from any square to any other without leaving the tank. */
export function isJoined(cells: readonly Cell[]): boolean {
  if (cells.length === 0) return false;
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length > 0) {
    const from = cells[queue.pop()!]!;
    cells.forEach((cell, n) => {
      if (!seen.has(n) && touches(from, cell)) {
        seen.add(n);
        queue.push(n);
      }
    });
  }
  return seen.size === cells.length;
}

/**
 * The total value (`src/features/pet/value.ts`) at which you get your nth extra square: 2, 5, 9,
 * 14, 20 and so on. The first comes after two sessions, and each one takes a little more than the
 * last.
 */
export function valueForSquare(n: number): number {
  return (n * (n + 3)) / 2;
}

/** How many squares a tank may have when its animals are worth `value` together. */
export function squaresAllowed(value: number): number {
  let extra = 0;
  while (STARTER_CELLS.length + extra < MAX_SQUARES && valueForSquare(extra + 1) <= value) extra += 1;
  return STARTER_CELLS.length + extra;
}

/** How much more value the next square takes, or `null` when the tank is as big as it gets. */
export function valueToNextSquare(value: number): number | null {
  const allowed = squaresAllowed(value);
  if (allowed >= MAX_SQUARES) return null;
  return valueForSquare(allowed - STARTER_CELLS.length + 1) - value;
}

export type SquareProblem = 'none-left' | 'past-the-edge' | 'not-touching' | 'would-split' | 'too-small';
export type SquareResult = { ok: true; cells: Cell[] } | { ok: false; reason: SquareProblem };

/** Adds the square, or takes it away if the tank already has it. */
export function toggleSquare(cells: readonly Cell[], cell: Cell, allowed: number): SquareResult {
  if (cells.some((c) => same(c, cell))) {
    const rest = cells.filter((c) => !same(c, cell));
    if (rest.length < MIN_SQUARES) return { ok: false, reason: 'too-small' };
    return isJoined(rest) ? { ok: true, cells: rest } : { ok: false, reason: 'would-split' };
  }
  if (!insideGrid(cell[0], cell[1])) return { ok: false, reason: 'past-the-edge' };
  if (!cells.some((c) => touches(c, cell))) return { ok: false, reason: 'not-touching' };
  if (cells.length >= allowed) return { ok: false, reason: 'none-left' };
  return { ok: true, cells: [...cells, cell] };
}
