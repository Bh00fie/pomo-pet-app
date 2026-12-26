import {
  insideGrid,
  isJoined,
  squaresAllowed,
  STARTER_CELLS,
  toggleSquare,
  valueForSquare,
  valueToNextSquare,
  type Cell,
} from '../plan';

/** Frozen, so any change to the input throws. */
const frozen = (cells: readonly Cell[]) =>
  Object.freeze(cells.map((c) => Object.freeze([c[0], c[1]] as const))) as readonly Cell[];

const STARTER = frozen([
  [0, 0], [1, 0], [2, 0],
  [0, 1], [1, 1], [2, 1],
]);

describe('the starting tank', () => {
  it('is three squares by two, all joined', () => {
    expect(STARTER_CELLS).toEqual(STARTER);
    expect(isJoined(STARTER_CELLS)).toBe(true);
  });
});

describe('isJoined', () => {
  it('does not count squares that only meet at a corner', () => {
    expect(isJoined([[0, 0], [1, 1]])).toBe(false);
  });

  it('is false for two separate parts and for no squares', () => {
    expect(isJoined([[0, 0], [1, 0], [3, 0]])).toBe(false);
    expect(isJoined([])).toBe(false);
  });

  it('follows a bend, in any order', () => {
    expect(isJoined([[2, 1], [0, 0], [2, 0], [1, 0]])).toBe(true);
  });
});

describe('insideGrid', () => {
  it('covers a 7 by 7 floor', () => {
    expect(insideGrid(-2, -1)).toBe(true);
    expect(insideGrid(4, 5)).toBe(true);
    expect(insideGrid(-3, 0)).toBe(false);
    expect(insideGrid(5, 0)).toBe(false);
    expect(insideGrid(0, -2)).toBe(false);
    expect(insideGrid(0, 6)).toBe(false);
  });
});

describe('how many squares', () => {
  it.each([
    [0, 6],
    [1, 6],
    [2, 7],
    [4, 7],
    [5, 8],
    [8, 8],
    [9, 9],
    [13, 9],
    [14, 10],
    [118, 19],
    [119, 20],
    [100_000, 20],
  ])('a value of %i allows %i squares', (value, squares) => {
    expect(squaresAllowed(value)).toBe(squares);
  });

  it('asks a little more for each square', () => {
    expect([1, 2, 3, 4, 5].map(valueForSquare)).toEqual([2, 5, 9, 14, 20]);
  });

  it.each([
    [0, 2],
    [1, 1],
    [2, 3],
    [8, 1],
    [118, 1],
  ])('at a value of %i the next square is %i away', (value, more) => {
    expect(valueToNextSquare(value)).toBe(more);
  });

  it('has no next square at the biggest size', () => {
    expect(valueToNextSquare(119)).toBeNull();
    expect(valueToNextSquare(500)).toBeNull();
  });
});

describe('toggleSquare', () => {
  it('adds a square that touches the tank', () => {
    expect(toggleSquare(STARTER, [3, 0], 7)).toEqual({ ok: true, cells: [...STARTER, [3, 0]] });
  });

  it('takes a square back, even with none spare', () => {
    expect(toggleSquare(STARTER, [2, 1], 6)).toEqual({
      ok: true,
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]],
    });
  });

  it('refuses when no squares are left', () => {
    expect(toggleSquare(STARTER, [3, 0], 6)).toEqual({ ok: false, reason: 'none-left' });
  });

  it('refuses a square past the edge, even one that touches', () => {
    expect(toggleSquare(frozen([[3, 0], [4, 0]]), [5, 0], 20)).toEqual({ ok: false, reason: 'past-the-edge' });
  });

  it('refuses a square that does not touch along a side', () => {
    expect(toggleSquare(STARTER, [0, 3], 20)).toEqual({ ok: false, reason: 'not-touching' });
    expect(toggleSquare(STARTER, [3, 2], 20)).toEqual({ ok: false, reason: 'not-touching' });
  });

  it('refuses to split the tank in two', () => {
    expect(toggleSquare(frozen([[0, 0], [1, 0], [2, 0]]), [1, 0], 20)).toEqual({ ok: false, reason: 'would-split' });
  });

  it('refuses to leave fewer than two squares', () => {
    expect(toggleSquare(frozen([[0, 0], [1, 0]]), [1, 0], 20)).toEqual({ ok: false, reason: 'too-small' });
  });
});
