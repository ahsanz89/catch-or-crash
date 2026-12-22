import { DISHES } from '../src/engine/menu';
import { MISSIONS, PLATES, activeMissions, choosePlate, missingDishes, settleRun, type RunResult } from '../src/engine/meta';
import { DEFAULT_PROGRESS, load, sanitizeProgress, save, type KV } from '../src/storage/storage';

const shift = (over: Partial<RunResult> = {}): RunResult => ({ score: 0, cherries: 0, dishes: 0, perfects: 0, streak: 0, tosses: 0, neats: 0, silly: 0, served: [], ...over });

describe('settling a shift', () => {
  it('pays cherries and missions once, and keeps the best score', () => {
    const a = settleRun(DEFAULT_PROGRESS, shift({ score: 300, cherries: 7, dishes: 4 }));
    expect(a.completed.map((m) => m.id)).toEqual(['dishes4']);
    expect(a.progress).toMatchObject({ coins: 12, best: 300, runs: 1 }); expect(a.newBest).toBe(true);
    const b = settleRun(a.progress, shift({ score: 200, dishes: 9 }));
    expect(b.progress).toMatchObject({ coins: 12, best: 300, runs: 2 }); expect(b.newBest).toBe(false);
  });
  it('fills the cookbook: best stars per dish, and each silly version once', () => {
    const served = [{ dish: 0, stars: 2, twist: null, layers: [] }, { dish: 0, stars: 1, twist: null, layers: [] }, { dish: 1, stars: 0, twist: 'duck' as const, layers: [] }, { dish: 1, stars: 0, twist: 'duck' as const, layers: [] }];
    const r = settleRun(DEFAULT_PROGRESS, shift({ served }));
    expect(r.progress.stars).toEqual({ eggtoast: 2 }); expect(r.progress.silly).toEqual({ 'smore:duck': 1 });
    expect(r).toMatchObject({ newDishes: [0], newSilly: 1 });
    expect(missingDishes(r.progress)).toHaveLength(DISHES.length - 1);
    expect(settleRun(r.progress, shift({ served }))).toMatchObject({ newDishes: [], newSilly: 0 });
  });
  it('moves on to new missions', () => {
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
    const all = Object.fromEntries(MISSIONS.map((m) => [m.id, m.target]));
    expect(activeMissions({ ...DEFAULT_PROGRESS, missions: all })).toEqual([]); expect(activeMissions(DEFAULT_PROGRESS)).toHaveLength(3);
  });
});
describe('plates and saving', () => {
  it('buys a plate only with enough cherries', () => {
    expect(choosePlate(DEFAULT_PROGRESS, 1)).toBeNull(); expect(choosePlate(DEFAULT_PROGRESS, 99)).toBeNull();
    const p = choosePlate({ ...DEFAULT_PROGRESS, coins: 35 }, 1)!; expect(p).toMatchObject({ coins: 35 - PLATES[1].cost, skin: 1, unlocked: [0, 1] });
    expect(choosePlate(p, 0)).toMatchObject({ coins: p.coins, skin: 0 });
  });
  it('saves, reloads and survives a damaged save', async () => {
    const m = new Map<string, string>(); const kv: KV = { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } };
    await save(kv, 'p', { ...DEFAULT_PROGRESS, best: 9 }); expect(await load(kv, 'p', DEFAULT_PROGRESS)).toMatchObject({ best: 9 });
    m.set('p', '{oops'); expect(await load(kv, 'p', DEFAULT_PROGRESS)).toEqual(DEFAULT_PROGRESS);
    expect(sanitizeProgress({ ...DEFAULT_PROGRESS, coins: -4, skin: 5, stars: null as never })).toMatchObject({ coins: 0, skin: 0, stars: {} });
  });
});
