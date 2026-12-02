import { createRng } from './rng';
import { K } from './config';

export type Kind = 'coin' | 'gem' | 'bomb' | 'shield';
export interface Item { id: number; kind: Kind; x: number; y: number; lane: number; done: boolean }
export interface State {
  phase: 'ready' | 'playing' | 'paused' | 'over';
  time: number; fall: number; x: number; targetX: number;
  items: Item[]; score: number; combo: number; lives: number; shield: number;
  caught: number; gems: number; bombsHit: number; missed: number; rows: number;
  nextRow: number; nextId: number; seed: number; calls: number;
}
export interface Ev { caught?: Kind; hit?: boolean; shielded?: boolean; missed?: boolean; died?: boolean }

const rnd = (s: State) => createRng(s.seed + s.calls++ * 7919)();
export const dailySeed = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
export const laneX = (lane: number) => lane * K.laneW + K.laneW / 2;
export const rowInterval = (fall: number) => Math.max(K.minRowTime, 260 / fall);

export function create(seed: number): State {
  return { phase: 'ready', time: 0, fall: K.startFall, x: K.width / 2, targetX: K.width / 2, items: [], score: 0, combo: 0, lives: K.lives, shield: 0,
    caught: 0, gems: 0, bombsHit: 0, missed: 0, rows: 0, nextRow: 0.4, nextId: 1, seed, calls: 0 };
}

/** One row: bonus waves are all good items; normal rows always leave >=1 bomb-free lane and >=1 good item. */
export function makeRow(s: State): Item[] {
  const inWave = s.rows >= 6 && (s.rows % K.waveEvery) < K.waveRows;
  const kinds: (Kind | null)[] = new Array(K.lanes).fill(null);
  const good = Math.floor(rnd(s) * K.lanes);
  kinds[good] = rnd(s) < 0.15 ? 'gem' : 'coin';
  if (inWave) { for (let i = 0; i < K.lanes; i++) if (rnd(s) < 0.7) kinds[i] = rnd(s) < 0.3 ? 'gem' : 'coin'; }
  else {
    const diff = Math.min(1, (s.fall - K.startFall) / (K.maxFall - K.startFall));
    const maxBombs = 1 + Math.floor(diff * 2); // 1..3 of 5 lanes, never all
    let b = 0;
    for (let i = 0; i < K.lanes && b < maxBombs; i++) if (i !== good && kinds[i] === null && rnd(s) < 0.35 + diff * 0.2) { kinds[i] = 'bomb'; b++; }
    if (rnd(s) < 0.06) { const f = kinds.findIndex((k, i) => k === null && i !== good); if (f >= 0) kinds[f] = 'shield'; }
  }
  const out: Item[] = [];
  kinds.forEach((k, lane) => { if (k) out.push({ id: s.nextId++, kind: k, x: laneX(lane), y: 760, lane, done: false }); });
  s.rows++; return out;
}

export function setTarget(s: State, x: number) { s.targetX = Math.max(K.catcherW / 2, Math.min(K.width - K.catcherW / 2, x)); if (s.phase === 'ready') s.phase = 'playing'; }
export const pause = (s: State) => { if (s.phase === 'playing') s.phase = 'paused'; };
export const resume = (s: State) => { if (s.phase === 'paused') s.phase = 'playing'; };

export function step(s: State, dt: number): Ev[] {
  const evs: Ev[] = [];
  if (s.phase !== 'playing') return evs;
  dt = Math.min(dt, 1 / 30); s.time += dt;
  s.fall = Math.min(K.maxFall, s.fall + K.fallPerSec * dt);
  s.shield = Math.max(0, s.shield - dt);
  const d = s.targetX - s.x, m = K.catcherSpeed * dt; s.x += Math.abs(d) <= m ? d : Math.sign(d) * m;
  s.nextRow -= dt;
  if (s.nextRow <= 0) { s.items.push(...makeRow(s)); s.nextRow += rowInterval(s.fall); }
  for (const it of s.items) {
    it.y -= s.fall * dt;
    if (it.done) continue;
    const hit = it.y < K.catcherY + K.catcherH && it.y + K.itemSize > K.catcherY && Math.abs(it.x - s.x) < (K.catcherW + K.itemSize) / 2 - 4;
    if (hit) {
      it.done = true;
      if (it.kind === 'bomb') {
        if (s.shield > 0) evs.push({ shielded: true });
        else { s.lives--; s.combo = 0; s.bombsHit++; evs.push({ hit: true }); if (s.lives <= 0) { s.phase = 'over'; evs.push({ died: true }); break; } }
      } else if (it.kind === 'shield') { s.shield = K.shieldTime; evs.push({ caught: 'shield' }); }
      else { s.combo++; s.caught++; if (it.kind === 'gem') s.gems++; s.score += (it.kind === 'gem' ? 5 : 1) * Math.min(1 + Math.floor(s.combo / 5), 5); evs.push({ caught: it.kind }); }
    } else if (it.y + K.itemSize < K.catcherY - 10) {
      it.done = true; if (it.kind === 'coin' || it.kind === 'gem') { s.combo = 0; s.missed++; evs.push({ missed: true }); }
    }
  }
  s.items = s.items.filter((i) => i.y > -60);
  return evs;
}
