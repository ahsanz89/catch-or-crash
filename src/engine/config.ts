/** All gameplay tuning. x is in world units: the kitchen is 360 wide. Heights are times, so every screen plays the same. */
export const WORLD = {
  width: 360,
  /** Food falls in five columns. */
  columns: [48, 114, 180, 246, 312],
  columnGap: 66,
  /** Top speed of the plate, units per second. */
  plateSpeed: 900,
  minX: 40,
  maxX: 320,
  /** Speed the generator assumes a relaxed player moves at. About half of what the plate can do. */
  comfortSpeed: 480,
  /** Right food is caught this far off-centre, wrong things only this far: mistakes in the player's favour. */
  rightReach: 44,
  wrongReach: 24,
  /** Right food can still be caught this long after it reaches the plate. */
  lateCatch: 0.09,
  neatReach: 9,
  maxGiggles: 3,
  /** This many wrong things and the plate goes out as it is. */
  maxSilly: 3,
  streakPerMultiplier: 5,
  maxMultiplier: 5,
  /** Perfect dishes in a row that settle one giggle. */
  perfectsPerGiggle: 3,
  serveTime: 1.5,
  waveEvery: 4,
  waveDrops: 14,
  waveInterval: 0.42,
  waveFall: 1.7,
  /** Share of the bell that must be left for the third star. */
  quickShare: 0.45,
  easyOrders: 6,
  /** A full shift. Serving this many is the best a player can do; the score then depends on how well. */
  fullShift: 50,
};
/** The simulation always advances in fixed steps, so a seed plus inputs replays identically. */
export const STEP = 1 / 120;
/** Reusable on-screen views for falling things. */
export const SLOTS = 16;

/** 0 until plate 14, 1 from plate 50. */
function rushFor(served: number): number {
  'worklet';
  return Math.max(0, Math.min(1, (served - 14) / 36));
}

export interface Level {
  /** Seconds from the awning to the plate. */
  fall: number;
  /** Seconds between rows. */
  interval: number;
  /** Things in a row may land this much early or late. */
  stagger: number;
  decoys: number;
  decoyChance: number;
  /** Chance of a row without the ingredient you need. */
  filler: number;
  /** Columns the next ingredient may be away from the last one, at a comfortable speed. */
  reach: number;
}
export function levelFor(served: number, easy: boolean): Level {
  'worklet';
  const k = easy ? 0 : Math.min(1, served / 14);
  // The supper rush keeps climbing, slowly, for players who are still going.
  const rush = easy ? 0 : rushFor(served);
  const interval = easy ? 1.45 : 1.2 - 0.42 * k - 0.2 * rush;
  const stagger = easy ? 0 : 0.14 * k - 0.03 * rush;
  return {
    fall: easy ? 2.9 : 2.45 - 0.9 * k - 0.42 * rush,
    interval,
    stagger,
    decoys: easy ? 1 : served === 0 ? 1 : Math.min(3, 1 + Math.floor(k * 3)),
    decoyChance: easy ? 0.45 : 0.45 + 0.25 * k + 0.15 * rush,
    filler: easy ? 0 : 0.1 + 0.12 * k,
    reach: Math.min(4, Math.floor(((interval - 2 * stagger) * WORLD.comfortSpeed) / WORLD.columnGap)),
  };
}
/** Seconds before the bell rings. At least twice what a clean run of the dish needs, and one and a half times in the late rush. */
export function bellFor(steps: number, served: number): number {
  'worklet';
  const l = levelFor(served, false);
  const slack = 2 - 0.5 * rushFor(served);
  return 5 + (l.fall + steps * l.interval) * slack;
}
