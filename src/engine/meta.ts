import type { Progress } from '../storage/storage';
export const SKINS = [
  { name: 'Classic basket', cost: 0, color: '#FF9F43' }, { name: 'Ocean bucket', cost: 40, color: '#4DA3FF' },
  { name: 'Mint bin', cost: 80, color: '#3DDC97' }, { name: 'Royal pot', cost: 150, color: '#C792FF' },
];
export const MISSIONS = [
  { id: 'catch40', label: 'Catch 40 items in one run', target: 40, key: 'caught' },
  { id: 'gems5', label: 'Catch 5 gems in one run', target: 5, key: 'gems' },
  { id: 'score150', label: 'Score 150 in one run', target: 150, key: 'score' },
];
export function applyRun(p: Progress, r: { score: number; caught: number; gems: number; daily?: boolean; dailyKey?: number }): Progress {
  const vals: Record<string, number> = r as any; const missions = { ...p.missions };
  for (const m of MISSIONS) missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(vals[m.key] ?? 0, m.target));
  const dailyBest = { ...((p as any).dailyBest ?? {}) };
  if (r.daily && r.dailyKey) dailyBest[r.dailyKey] = Math.max(dailyBest[r.dailyKey] ?? 0, r.score);
  return { ...p, best: r.daily ? p.best : Math.max(p.best, r.score), coins: p.coins + r.gems * 2 + Math.floor(r.caught / 10), runs: p.runs + 1, missions, dailyBest } as Progress;
}
export function buySkin(p: Progress, i: number): Progress | null {
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < SKINS[i].cost) return null;
  return { ...p, coins: p.coins - SKINS[i].cost, unlocked: [...p.unlocked, i], skin: i };
}
