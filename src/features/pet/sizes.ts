/**
 * How long each animal is, from end to end. A square of the tank is 1.3 wide.
 *
 * The order is the order in real life: a clownfish can never be bigger than a shark. The gaps are
 * squeezed, because a real whale is over a hundred clownfish long and the small ones still have to
 * show up on a phone. A Fry is .55 of the full length and a Juvenile .77, so even a baby shark is
 * longer than any clownfish (`sizes.test.ts` checks that).
 *
 * The 3D tank reads this file too (`src/features/tank/web/creatures.js`), so it is plain data with
 * no imports. Run `npm run tank` after changing it.
 */
export const FULL_LENGTH: Record<string, number> = {
  'coral-tetra': 0.34,
  'indigo-betta': 0.39,
  clownfish: 0.42,
  seahorse: 0.46,
  crab: 0.48,
  axolotl: 0.51,
  puffer: 0.52,
  angler: 0.56,
  jellyfish: 0.62,
  'golden-koi': 0.66,
  octopus: 0.7,
  turtle: 0.78,
  stingray: 0.92,
  'reef-shark': 1.02,
  whale: 1.25,
};

/** Fry, Juvenile, Elder, as a share of the full length. */
export const AGE_LENGTH = [0.55, 0.77, 1] as const;
