import { SLOTS, STEP, WORLD, bellFor, levelFor } from './config';
import { DISHES, FOODS, SILLY, THICK, type Food, type Kind, type SillyThing, type Twist } from './menu';
import { nextSeed, seedToFloat } from './rng';
import type { GameEvent, GameState, Item, Layer, Mode } from './types';

/*
 * Pure game rules: no React, no timers, no randomness outside the seed. Functions change the state
 * object in place and are worklets: they run on the UI thread in the app and as plain functions in
 * tests. The worklet compiler captures helpers when a function is defined, so every helper must
 * appear above the functions that call it.
 */

function random(s: GameState): number {
  'worklet';
  s.rng = nextSeed(s.rng);
  return seedToFloat(s.rng);
}
export function multiplier(s: GameState): number {
  'worklet';
  return Math.min(WORLD.maxMultiplier, 1 + Math.floor(s.streak / WORLD.streakPerMultiplier));
}
export function isSilly(kind: Kind): boolean {
  'worklet';
  return SILLY.includes(kind as SillyThing);
}
export function needed(s: GameState): Food | null {
  'worklet';
  return s.stage === 'cook' && s.step < DISHES[s.dish].steps.length ? DISHES[s.dish].steps[s.step] : null;
}
/** 0 at the awning, 1 at the plate, more once it has gone past. */
export function progressOf(s: GameState, i: Item): number {
  'worklet';
  return 1 - (i.land - s.time) / i.fall;
}
/** True for things worth catching right now. */
export function isRight(s: GameState, i: Item): boolean {
  'worklet';
  return i.bonus || i.kind === 'lid' || i.kind === needed(s);
}

function drop(s: GameState, kind: Kind, column: number, land: number, fall: number, offered: boolean, bonus: boolean, events: GameEvent[]): void {
  'worklet';
  const id = ++s.spawned;
  s.items.push({ id, slot: id % SLOTS, kind, x: WORLD.columns[column], land, fall, offered, bonus, judged: false, gone: false });
  if (!events.includes('spawn')) events.push('spawn');
}

/** Something that is not wanted now or next, so a decoy can never quietly become the right thing. */
function decoyKind(s: GameState): Kind {
  'worklet';
  if (random(s) < 0.5) return SILLY[Math.floor(random(s) * SILLY.length)];
  const steps = DISHES[s.dish].steps;
  const near = [steps[s.step], steps[s.offer - 1], steps[s.offer], steps[s.offer + 1]];
  const pool: Food[] = [];
  // Later ingredients of this very dish are the most tempting.
  for (const k of random(s) < 0.6 ? steps : FOODS) if (!near.includes(k)) pool.push(k);
  if (pool.length === 0) for (const k of FOODS) if (!near.includes(k)) pool.push(k);
  return pool[Math.floor(random(s) * pool.length)];
}

/** One row: the next ingredient within comfortable reach, plus decoys. At least two of the five columns stay free of decoys. */
function cookRow(s: GameState, events: GameEvent[]): void {
  'worklet';
  const l = levelFor(s.served.length, s.easy);
  const land = s.time + l.fall + l.stagger;
  const offering = s.lastFiller || random(s) >= l.filler;
  s.lastFiller = !offering;
  let column = -1;
  if (offering) {
    const options: number[] = [];
    for (let c = 0; c < 5; c++) if (c !== s.lastColumn && Math.abs(c - s.lastColumn) <= l.reach) options.push(c);
    column = options[Math.floor(random(s) * options.length)];
    drop(s, DISHES[s.dish].steps[s.offer], column, land, l.fall, true, false, events);
    s.offer += 1;
    s.lastColumn = column;
  }
  const free: number[] = [];
  for (let c = 0; c < 5; c++) if (c !== column) free.push(c);
  for (let i = 0; i < l.decoys; i++) {
    if (random(s) >= l.decoyChance) continue;
    const c = free.splice(Math.floor(random(s) * free.length), 1)[0];
    drop(s, decoyKind(s), c, land + (random(s) * 2 - 1) * l.stagger, l.fall, false, false, events);
  }
  if (!offering && !s.lid && random(s) < 0.5) {
    drop(s, 'lid', free[Math.floor(random(s) * free.length)], land, l.fall, false, false, events);
  }
  s.nextRow = s.time + l.interval;
}

function waveRow(s: GameState, events: GameEvent[]): void {
  'worklet';
  const turn = random(s) < 0.5 ? -1 : 1;
  const c = s.lastColumn + turn;
  s.lastColumn = c < 0 ? 1 : c > 4 ? 3 : c;
  drop(s, 'cherry', s.lastColumn, s.time + WORLD.waveFall, WORLD.waveFall, false, true, events);
  s.waveLeft -= 1;
  s.nextRow = s.time + WORLD.waveInterval;
}

export const LESSONS = 5;
const LESSON_DROPS: { kind: Kind; column: number }[] = [
  { kind: 'toast', column: 1 }, { kind: 'butter', column: 3 }, { kind: 'duck', column: 2 }, { kind: 'duck', column: 2 }, { kind: 'egg', column: 1 },
];
/** Tutorial: one thing at a time, sent again until it is caught. Lesson 3 waits for a toss. */
function lessonRow(s: GameState, events: GameEvent[]): void {
  'worklet';
  if (s.lesson === 3 || s.lesson >= LESSONS || s.items.some((i) => !i.gone && !i.judged)) return;
  const d = LESSON_DROPS[s.lesson];
  drop(s, d.kind, d.column, s.time + 2.7, 2.7, s.lesson !== 2, false, events);
  s.nextRow = s.time + 0.4;
}

function newOrder(s: GameState, events: GameEvent[]): void {
  'worklet';
  const n = s.served.length;
  const tier = s.mode === 'demo' ? 2 : s.easy ? (n < 3 ? 0 : 1) : n < 2 ? 0 : n < 5 ? 1 : 2;
  const pool: number[] = [];
  const fresh: number[] = [];
  for (let i = 0; i < DISHES.length; i++) {
    if (DISHES[i].tier > tier || s.recent.includes(i)) continue;
    pool.push(i);
    if (s.wanted.includes(i)) fresh.push(i);
  }
  const from = fresh.length > 0 && random(s) < 0.6 ? fresh : pool;
  s.dish = s.mode === 'tutorial' ? 0 : from[Math.floor(random(s) * from.length)];
  s.recent.push(s.dish);
  if (s.recent.length > 3) s.recent.shift();
  s.stage = 'cook';
  s.step = 0;
  s.offer = 0;
  s.layers = [];
  s.pile = 0;
  s.clean = true;
  s.lastFiller = true; // the first row always brings the first ingredient
  s.nextRow = s.time + 0.25;
  s.bellMax = bellFor(DISHES[s.dish].steps.length, n);
  s.bell = s.bellMax;
  events.push('order');
}

export function createGame(options: { seed: number; mode?: Mode; easy?: boolean; wanted?: number[] }): GameState {
  'worklet';
  const mode = options.mode ?? 'shift';
  const s: GameState = {
    phase: mode === 'demo' ? 'playing' : 'ready', mode, easy: mode === 'shift' ? options.easy ?? false : true, time: 0, carry: 0, stage: 'cook', stageTime: 0,
    x: WORLD.width / 2, target: WORLD.width / 2, dish: 0, step: 0, offer: 0, recent: [], wanted: options.wanted ?? [], layers: [], pile: 0, items: [],
    nextRow: 0, lastColumn: 2, lastFiller: true, waveLeft: 0, bell: 0, bellMax: 1, lid: false, clean: true, giggles: 0, perfectRun: 0,
    streak: 0, bestStreak: 0, score: 0, cherries: 0, perfects: 0, tosses: 0, neats: 0, served: [], lesson: 0, spawned: 0, rng: options.seed >>> 0,
  };
  newOrder(s, []);
  return s;
}

export function start(s: GameState): void {
  'worklet';
  if (s.phase === 'ready') s.phase = 'playing';
}
/** Slides the plate by a finger movement, in world units. */
export function slide(s: GameState, dx: number): void {
  'worklet';
  start(s);
  if (s.phase !== 'playing') return;
  s.target = Math.max(WORLD.minX, Math.min(WORLD.maxX, s.target + dx));
}
/** Flicks the top thing off if it is wrong. Right food just does a flip and lands again, so a stray tap never hurts. */
export function toss(s: GameState): GameEvent[] {
  'worklet';
  start(s);
  if (s.phase !== 'playing' || s.stage !== 'cook' || s.layers.length === 0) return [];
  const top = s.layers[s.layers.length - 1];
  if (top.right) return ['flip'];
  s.layers.pop();
  s.pile -= THICK[top.kind];
  s.tosses += 1;
  s.score += 5;
  if (s.mode === 'tutorial' && s.lesson === 3) {
    s.lesson = 4;
    s.nextRow = s.time + 0.5;
    return ['toss', 'lesson'];
  }
  return ['toss'];
}
export function pause(s: GameState): void {
  'worklet';
  if (s.phase === 'playing') s.phase = 'paused';
}
export function resume(s: GameState): void {
  'worklet';
  if (s.phase !== 'paused') return;
  s.phase = 'playing';
  s.carry = 0;
}

/** Name of what went wrong with a plate, or null if it is just as ordered. */
export function twistOf(layers: Layer[], complete: boolean): Twist | null {
  'worklet';
  const odd = layers.find((l) => !l.right && isSilly(l.kind));
  if (odd) return odd.kind as Twist;
  if (layers.some((l) => !l.right)) return 'mixed';
  return complete ? null : 'half';
}

function serve(s: GameState, events: GameEvent[]): void {
  'worklet';
  const complete = s.step >= DISHES[s.dish].steps.length;
  const twist = twistOf(s.layers, complete);
  const left = s.easy ? 0 : Math.max(0, s.bell / s.bellMax);
  let stars = 0;
  if (twist === null) {
    stars = !s.clean ? 1 : left >= WORLD.quickShare ? 3 : 2;
    s.score += (s.clean ? 100 : 50) + Math.round(left * 60);
    if (s.clean) {
      s.perfects += 1;
      s.perfectRun += 1;
      s.cherries += 1;
      if (s.perfectRun >= WORLD.perfectsPerGiggle) {
        s.perfectRun = 0;
        if (s.giggles > 0) {
          s.giggles -= 1;
          events.push('settle');
        }
      }
    } else s.perfectRun = 0;
  } else {
    s.score += 20;
    s.perfectRun = 0;
    s.giggles += 1;
    events.push('giggle');
  }
  s.served.push({ dish: s.dish, stars, twist, layers: s.layers.map((l) => l.kind) });
  for (const i of s.items) i.gone = true;
  s.stage = 'serve';
  s.stageTime = 0;
  events.push('serve');
}

function afterServe(s: GameState, events: GameEvent[]): void {
  'worklet';
  const n = s.served.length;
  if (s.mode === 'tutorial' || (s.mode === 'shift' && s.easy && n >= WORLD.easyOrders)) {
    s.phase = 'done';
    events.push('done');
    return;
  }
  if (!s.easy && s.giggles >= WORLD.maxGiggles) {
    s.phase = 'over';
    events.push('over');
    return;
  }
  if (s.mode === 'shift' && n >= WORLD.fullShift) {
    s.phase = 'done';
    events.push('done');
    return;
  }
  if (s.mode === 'shift' && n % (s.easy ? 3 : WORLD.waveEvery) === 0) {
    s.stage = 'wave';
    s.waveLeft = WORLD.waveDrops;
    s.layers = [];
    s.pile = 0;
    s.nextRow = s.time;
    events.push('wave');
    return;
  }
  newOrder(s, events);
}

function catchItem(s: GameState, i: Item, events: GameEvent[]): void {
  'worklet';
  i.gone = true;
  i.judged = true;
  if (i.kind === 'lid') {
    s.lid = true;
    events.push('lid');
    return;
  }
  if (isRight(s, i)) {
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    const m = multiplier(s);
    s.score += 10 * m;
    if (Math.abs(i.x - s.x) <= WORLD.neatReach) {
      s.neats += 1;
      s.score += 5 * m;
      events.push('neat');
    }
    if (i.bonus) {
      s.cherries += 1;
      events.push('cherry');
      return;
    }
    s.layers.push({ id: i.id, kind: i.kind, right: true });
    s.pile += THICK[i.kind];
    s.step += 1;
    s.offer = Math.max(s.offer, s.step);
    events.push('catch');
    if (s.mode === 'tutorial') {
      s.lesson += 1;
      s.nextRow = s.time + 0.5;
      events.push('lesson');
    }
    if (s.step >= DISHES[s.dish].steps.length) serve(s, events);
    return;
  }
  if (s.lid) {
    s.lid = false;
    events.push('bounce');
    return;
  }
  s.streak = 0;
  s.clean = false;
  s.layers.push({ id: i.id, kind: i.kind, right: false });
  s.pile += THICK[i.kind];
  events.push('wrong');
  if (s.mode === 'tutorial') {
    s.lesson = 3;
    events.push('lesson');
    return;
  }
  if (s.layers.filter((l) => !l.right).length >= WORLD.maxSilly) serve(s, events);
}

function tick(s: GameState, events: GameEvent[]): void {
  'worklet';
  s.time += STEP;
  s.stageTime += STEP;
  const d = s.target - s.x;
  const most = WORLD.plateSpeed * STEP;
  s.x += Math.max(-most, Math.min(most, d));

  if (s.stage === 'serve') {
    if (s.stageTime >= WORLD.serveTime) afterServe(s, events);
  } else if (s.stage === 'wave') {
    if (s.waveLeft > 0 && s.time >= s.nextRow) waveRow(s, events);
    else if (s.waveLeft === 0 && !s.items.some((i) => !i.gone && !i.judged)) newOrder(s, events);
  } else if (s.time >= s.nextRow) {
    if (s.mode === 'tutorial') lessonRow(s, events);
    else if (s.offer < DISHES[s.dish].steps.length) cookRow(s, events);
  }

  for (const i of s.items) {
    if (i.gone || i.judged || s.time < i.land) continue;
    const dx = Math.abs(i.x - s.x);
    if (isRight(s, i)) {
      if (dx <= WORLD.rightReach) catchItem(s, i, events);
      else if (s.time >= i.land + WORLD.lateCatch) {
        i.judged = true;
        if (i.kind === needed(s) && !i.bonus) {
          s.offer = s.step; // send it again
          s.streak = 0;
          if (s.mode !== 'tutorial') s.clean = false;
          events.push('miss');
        }
      }
    } else {
      i.judged = true;
      if (dx <= WORLD.wrongReach) catchItem(s, i, events);
    }
    if (s.stage === 'serve') break; // the plate just went out
  }
  if (!s.easy && s.stage === 'cook') {
    s.bell -= STEP;
    if (s.bell <= 0) {
      events.push('bell');
      serve(s, events);
    }
  }
  while (s.items.length > 0 && (s.items[0].gone || s.time > s.items[0].land + 0.6)) s.items.shift();
}

/** Advances by a frame's worth of real time in fixed steps and returns what happened. */
export function advance(s: GameState, dt: number): GameEvent[] {
  'worklet';
  const events: GameEvent[] = [];
  if (s.phase !== 'playing') return events;
  s.carry += Math.min(dt, 0.1); // a long hitch slows the game down rather than skipping ahead
  while (s.carry >= STEP && s.phase === 'playing') {
    s.carry -= STEP;
    tick(s, events);
  }
  return events;
}

/** Gus on his own, for the home screen: he goes for the next right thing and flicks off mistakes. */
export function autopilot(s: GameState): GameEvent[] {
  'worklet';
  let next: Item | null = null;
  for (const i of s.items) if (!i.gone && !i.judged && isRight(s, i) && (next === null || i.land < next.land)) next = i;
  if (next !== null && next.land - s.time < 1.1) s.target += Math.max(-3.2, Math.min(3.2, next.x - s.target));
  const top = s.layers[s.layers.length - 1];
  return top && !top.right && random(s) < 0.03 ? toss(s) : [];
}
