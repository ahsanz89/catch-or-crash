import type { Kind, Twist } from './menu';

export type Phase = 'ready' | 'playing' | 'paused' | 'over' | 'done';
export type Mode = 'shift' | 'tutorial' | 'demo';
export interface Item {
  id: number;
  /** Which reusable view draws it. */
  slot: number;
  kind: Kind;
  x: number;
  /** Game time at which it reaches the plate, and how long the whole fall takes. */
  land: number;
  fall: number;
  /** Offered as the next ingredient. */
  offered: boolean;
  /** A bonus cherry, not an ingredient. */
  bonus: boolean;
  /** Its moment at the plate has been settled. */
  judged: boolean;
  /** Caught or cleared away: no longer drawn. */
  gone: boolean;
}
export interface Layer { id: number; kind: Kind; right: boolean }
export interface Served { dish: number; stars: number; twist: Twist | null; layers: Kind[] }
export type GameEvent =
  | 'spawn' | 'catch' | 'neat' | 'wrong' | 'bounce' | 'toss' | 'flip' | 'miss' | 'lid' | 'cherry' | 'bell' | 'serve' | 'giggle' | 'settle'
  | 'order' | 'wave' | 'lesson' | 'over' | 'done';

export interface GameState {
  phase: Phase;
  mode: Mode;
  easy: boolean;
  time: number;
  carry: number;
  stage: 'cook' | 'serve' | 'wave';
  stageTime: number;
  x: number;
  target: number;
  dish: number;
  /** Next ingredient needed. */
  step: number;
  /** Next ingredient the kitchen will send. */
  offer: number;
  recent: number[];
  /** Dishes the cookbook is still missing: these are ordered more often. */
  wanted: number[];
  layers: Layer[];
  /** Height of the pile in world units. */
  pile: number;
  items: Item[];
  nextRow: number;
  lastColumn: number;
  lastFiller: boolean;
  waveLeft: number;
  bell: number;
  bellMax: number;
  lid: boolean;
  /** Nothing wrong caught and nothing needed missed on this dish. */
  clean: boolean;
  giggles: number;
  perfectRun: number;
  streak: number;
  bestStreak: number;
  score: number;
  cherries: number;
  perfects: number;
  tosses: number;
  neats: number;
  served: Served[];
  lesson: number;
  spawned: number;
  rng: number;
}
