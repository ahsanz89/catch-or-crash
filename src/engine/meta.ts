import type { Progress } from '../storage/storage';
import { DISHES, TWISTS } from './menu';
import type { Served } from './types';

/** The plates you can earn, in the order they are drawn in art.json. */
export const PLATES = [
  { id: 'plate', name: 'Blue plate', cost: 0 },
  { id: 'skillet', name: 'Iron skillet', cost: 30 },
  { id: 'board', name: 'Bread board', cost: 70 },
  { id: 'stand', name: 'Cake stand', cost: 120 },
  { id: 'record', name: 'Hit record', cost: 200 },
  { id: 'tray', name: 'Silver tray', cost: 300 },
];

export interface RunResult {
  score: number; cherries: number; dishes: number; perfects: number; streak: number; tosses: number; neats: number; silly: number; served: Served[];
}
type Measure = Exclude<keyof RunResult, 'served'>;
export interface Mission { id: string; label: string; measure: Measure; target: number; reward: number }
/** Three are active at a time, in this order. All are "in one shift". */
export const MISSIONS: Mission[] = [
  { id: 'dishes4', label: 'Serve 4 plates', measure: 'dishes', target: 4, reward: 5 },
  { id: 'perfect2', label: 'Make 2 perfect plates', measure: 'perfects', target: 2, reward: 8 },
  { id: 'silly1', label: 'Send out a silly plate', measure: 'silly', target: 1, reward: 5 },
  { id: 'toss2', label: 'Toss off 2 mistakes', measure: 'tosses', target: 2, reward: 8 },
  { id: 'streak15', label: 'Catch 15 right things in a row', measure: 'streak', target: 15, reward: 10 },
  { id: 'neat8', label: 'Catch 8 things dead centre', measure: 'neats', target: 8, reward: 10 },
  { id: 'score2500', label: 'Score 2,500', measure: 'score', target: 2500, reward: 15 },
  { id: 'perfect8', label: 'Make 8 perfect plates', measure: 'perfects', target: 8, reward: 20 },
  { id: 'dishes15', label: 'Serve 15 plates', measure: 'dishes', target: 15, reward: 25 },
  { id: 'streak50', label: 'Catch 50 right things in a row', measure: 'streak', target: 50, reward: 30 },
  { id: 'score12000', label: 'Score 12,000', measure: 'score', target: 12000, reward: 50 },
];
export const activeMissions = (p: Progress): Mission[] => MISSIONS.filter((m) => (p.missions[m.id] ?? 0) < m.target).slice(0, 3);

export const sillyKey = (dish: number, twist: string) => `${DISHES[dish].id}:${twist}`;
export const dishStars = (p: Progress, i: number) => p.stars[DISHES[i].id] ?? 0;
export const totalStars = (p: Progress) => DISHES.reduce((n, _, i) => n + dishStars(p, i), 0);
export const cookedCount = (p: Progress) => DISHES.filter((_, i) => dishStars(p, i) > 0).length;
export const sillyCount = (p: Progress) => DISHES.reduce((n, _, i) => n + TWISTS.filter((t) => p.silly[sillyKey(i, t)]).length, 0);
export const MAX_SILLY = DISHES.length * TWISTS.length;
export const missingDishes = (p: Progress): number[] => DISHES.map((_, i) => i).filter((i) => dishStars(p, i) === 0);

export interface Settled { progress: Progress; completed: Mission[]; newBest: boolean; newDishes: number[]; newSilly: number }
/** Banks a finished shift: best score, cherries, missions and cookbook pages. */
export function settleRun(p: Progress, run: RunResult): Settled {
  const missions = { ...p.missions };
  const completed: Mission[] = [];
  for (const m of activeMissions(p)) {
    missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(run[m.measure], m.target));
    if (missions[m.id] >= m.target) completed.push(m);
  }
  const stars = { ...p.stars };
  const silly = { ...p.silly };
  const newDishes: number[] = [];
  let newSilly = 0;
  for (const s of run.served) {
    const id = DISHES[s.dish].id;
    if (s.twist) {
      const key = sillyKey(s.dish, s.twist);
      if (!silly[key]) newSilly += 1;
      silly[key] = 1;
    } else {
      if (!stars[id]) newDishes.push(s.dish);
      stars[id] = Math.max(stars[id] ?? 0, s.stars);
    }
  }
  return {
    completed, newDishes, newSilly, newBest: run.score > p.best,
    progress: {
      ...p, missions, stars, silly, best: Math.max(p.best, run.score), runs: p.runs + 1,
      coins: p.coins + run.cherries + completed.reduce((n, m) => n + m.reward, 0),
    },
  };
}

/** Uses an owned plate or buys it. Returns null when there are not enough cherries. */
export function choosePlate(p: Progress, i: number): Progress | null {
  if (!PLATES[i]) return null;
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < PLATES[i].cost) return null;
  return { ...p, coins: p.coins - PLATES[i].cost, unlocked: [...p.unlocked, i], skin: i };
}
