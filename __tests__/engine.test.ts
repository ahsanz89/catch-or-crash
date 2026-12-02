import { create, step, makeRow, setTarget, pause, resume, rowInterval, dailySeed, laneX } from '../src/engine/game';
import { K, REACH_TIME } from '../src/engine/config';

const run = (s: ReturnType<typeof create>, secs: number) => { for (let t = 0; t < secs * 60 && s.phase !== 'over'; t++) step(s, 1 / 60); };
const drop = (s: ReturnType<typeof create>, kind: any, x: number) => { s.nextRow = 1e9; s.items.push({ id: 900, kind, x, y: K.catcherY + 5, lane: 0, done: false }); };

describe('determinism', () => {
  it('same seed gives same rows', () => { const a = create(7), b = create(7); expect(makeRow(a)).toEqual(makeRow(b)); });
  it('daily seed stable', () => { expect(dailySeed(new Date('2026-12-02T01:00:00Z'))).toBe(20261202); });
});

describe('fairness', () => {
  it('every row has >=1 good item and never fills all lanes with bombs', () => {
    const s = create(3);
    for (let i = 0; i < 500; i++) { s.fall = K.startFall + (i % 190); const row = makeRow(s);
      expect(row.some((r) => r.kind === 'coin' || r.kind === 'gem')).toBe(true);
      expect(row.filter((r) => r.kind === 'bomb').length).toBeLessThan(K.lanes); }
  });
  it('safe lane is reachable between rows at any speed', () => {
    for (let f = K.startFall; f <= K.maxFall; f += 10) expect(rowInterval(f)).toBeGreaterThanOrEqual(REACH_TIME);
  });
  it('bonus waves contain no bombs', () => {
    const s = create(5); s.rows = K.waveEvery * 2; const r = makeRow(s); expect(r.some((i) => i.kind === 'bomb')).toBe(false);
  });
  it('bot following the safe lane survives 90s', () => {
    const s = create(11); setTarget(s, 180);
    for (let t = 0; t < 90 * 60 && s.phase !== 'over'; t++) {
      const passing = s.items.some((i) => i.y < K.catcherY + K.itemSize && i.y + K.itemSize > K.catcherY);
      const next = passing ? undefined : s.items.filter((i) => !i.done && i.kind !== 'bomb' && i.y > K.catcherY).sort((a, b) => a.y - b.y)[0];
      if (next) setTarget(s, next.x); step(s, 1 / 60);
    }
    expect(s.phase).toBe('playing'); expect(s.lives).toBe(K.lives);
  });
});

describe('catching and lives', () => {
  it('catching a coin scores and builds combo', () => { const s = create(1); s.phase = 'playing'; drop(s, 'coin', s.x); step(s, 0.001); expect(s.score).toBe(1); expect(s.combo).toBe(1); });
  it('gem is worth 5', () => { const s = create(1); s.phase = 'playing'; drop(s, 'gem', s.x); step(s, 0.001); expect(s.score).toBe(5); });
  it('bomb costs a life and resets combo', () => { const s = create(1); s.phase = 'playing'; s.combo = 4; drop(s, 'bomb', s.x); step(s, 0.001); expect(s.lives).toBe(2); expect(s.combo).toBe(0); });
  it('shield absorbs a bomb', () => { const s = create(1); s.phase = 'playing'; s.shield = 3; drop(s, 'bomb', s.x); step(s, 0.001); expect(s.lives).toBe(3); });
  it('shield pickup grants shield time', () => { const s = create(1); s.phase = 'playing'; drop(s, 'shield', s.x); step(s, 0.001); expect(s.shield).toBeGreaterThan(5); });
  it('third bomb ends the game', () => { const s = create(1); s.phase = 'playing'; s.lives = 1; drop(s, 'bomb', s.x); const ev = step(s, 0.001); expect(s.phase).toBe('over'); expect(ev.some((e) => e.died)).toBe(true); });
  it('missing a coin resets combo but costs no life', () => {
    const s = create(1); s.phase = 'playing'; s.combo = 3; s.items.push({ id: 5, kind: 'coin', x: 20, y: K.catcherY - 50, lane: 0, done: false }); s.x = 300; s.targetX = 300; s.nextRow = 1e9;
    step(s, 0.01); expect(s.combo).toBe(0); expect(s.lives).toBe(3);
  });
  it('combo multiplier increases score', () => { const s = create(1); s.phase = 'playing'; s.combo = 9; drop(s, 'coin', s.x); step(s, 0.001); expect(s.score).toBe(3); }); // combo 10 -> x3
});

describe('movement and lifecycle', () => {
  it('catcher speed is capped', () => { const s = create(1); setTarget(s, 340); const x0 = s.x; step(s, 1 / 30); expect(s.x - x0).toBeLessThanOrEqual(K.catcherSpeed / 30 + 1e-6); });
  it('target is clamped inside the screen', () => { const s = create(1); setTarget(s, -500); expect(s.targetX).toBe(K.catcherW / 2); });
  it('pause freezes', () => { const s = create(2); setTarget(s, 100); run(s, 1); pause(s); const j = JSON.stringify(s); step(s, 1); expect(JSON.stringify(s)).toBe(j); resume(s); expect(s.phase).toBe('playing'); });
  it('lane positions are inside the screen', () => { expect(laneX(0)).toBeGreaterThan(0); expect(laneX(K.lanes - 1)).toBeLessThan(K.width); });
});

import { applyRun, buySkin } from '../src/engine/meta';
import { DEFAULT_PROGRESS } from '../src/storage/storage';
describe('meta', () => {
  it('records best and mission progress', () => { const p = applyRun(DEFAULT_PROGRESS, { score: 160, caught: 45, gems: 6 }); expect(p.best).toBe(160); expect(p.missions.catch40).toBe(40); expect(p.coins).toBe(16); });
  it('daily runs track the day and keep endless best', () => { const p: any = applyRun(DEFAULT_PROGRESS, { score: 30, caught: 5, gems: 0, daily: true, dailyKey: 20261202 }); expect(p.best).toBe(0); expect(p.dailyBest[20261202]).toBe(30); });
  it('skins need coins', () => { expect(buySkin(DEFAULT_PROGRESS, 1)).toBeNull(); expect(buySkin({ ...DEFAULT_PROGRESS, coins: 50 }, 1)!.skin).toBe(1); });
});
