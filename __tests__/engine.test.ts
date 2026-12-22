import { SLOTS, STEP, WORLD, bellFor, levelFor } from '../src/engine/config';
import { LESSONS, advance, autopilot, createGame, isRight, isSilly, multiplier, needed, pause, progressOf, resume, slide, start, toss, twistOf } from '../src/engine/game';
import { DISHES, FOODS, NAMES, SILLY, THICK, TWISTS, twistName, type Kind } from '../src/engine/menu';
import type { GameEvent, GameState, Item } from '../src/engine/types';

const TICK = STEP * 1.0001;
const run = (s: GameState, secs: number) => {
  const out: GameEvent[] = [];
  for (let i = 0; i < Math.round(secs * 60); i++) out.push(...advance(s, 1 / 60));
  return out;
};
/** A shift with an empty kitchen: nothing falls unless the test drops it. */
const quiet = (over: Partial<GameState> = {}) => {
  const s = createGame({ seed: 1 });
  start(s);
  return Object.assign(s, { nextRow: 1e9, dish: 0 }, over) as GameState;
};
const drop = (s: GameState, kind: Kind, over: Partial<Item> = {}) => {
  const id = ++s.spawned;
  s.items.push({ id, slot: id % SLOTS, kind, x: s.x, land: s.time + 0.1, fall: 2, offered: false, bonus: false, judged: false, gone: false, ...over });
};
const feed = (s: GameState, ...kinds: Kind[]) => kinds.flatMap((k) => { drop(s, k); return run(s, 0.2); });

/**
 * A player who knows only what is on screen: things below the awning for `delay` seconds, and the ticket.
 * It moves at `speed`, aims up to `slop` units off, waits when something wrong is in the way, and
 * tosses a mistake `delay` seconds after making it.
 */
function playBot(o: { seed: number; easy?: boolean; delay: number; slop: number; speed: number; until: (s: GameState) => boolean }) {
  const s = createGame({ seed: o.seed, easy: o.easy });
  const events: GameEvent[] = [];
  let r = o.seed * 31 + 7;
  const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  let aim = { id: -1, x: 0 };
  let wrongFor = 0;
  start(s);
  while (s.phase === 'playing' && !o.until(s)) {
    const seen = s.items.filter((i) => !i.gone && !i.judged && progressOf(s, i) * i.fall > o.delay);
    const next = seen.filter((i) => isRight(s, i)).sort((a, b) => a.land - b.land)[0];
    if (next) {
      if (next.id !== aim.id) aim = { id: next.id, x: Math.max(WORLD.minX, Math.min(WORLD.maxX, next.x + (rnd() * 2 - 1) * o.slop)) };
      const threats = seen.filter((i) => !isRight(s, i) && i.land <= next.land + 0.02);
      const spare = next.land - s.time - Math.abs(aim.x - s.x) / o.speed;
      const hits = (wait: number) => threats.some((t) => {
        const moved = Math.max(0, t.land - s.time - wait) * o.speed;
        const d = aim.x - s.x;
        const at = s.x + Math.sign(d) * Math.min(Math.abs(d), moved);
        return Math.abs(at - t.x) < WORLD.wrongReach + 6;
      });
      if (!hits(0) || spare < 0.02) slide(s, Math.max(-o.speed * STEP, Math.min(o.speed * STEP, aim.x - s.target)));
    }
    const top = s.layers[s.layers.length - 1];
    wrongFor = top && !top.right ? wrongFor + STEP : 0;
    if (wrongFor > o.delay) { events.push(...toss(s)); wrongFor = 0; }
    events.push(...advance(s, TICK));
  }
  return { s, events };
}

describe('menu', () => {
  it('every dish uses real food, fits on the plate, and is unique', () => {
    for (const d of DISHES) {
      expect(d.steps.length).toBeGreaterThanOrEqual(3);
      expect(d.steps.length).toBeLessThanOrEqual(6);
      d.steps.forEach((k) => expect(FOODS).toContain(k));
    }
    expect(new Set(DISHES.map((d) => d.steps.join())).size).toBe(DISHES.length);
    expect(TWISTS.slice(0, SILLY.length)).toEqual([...SILLY]);
    for (const k of [...FOODS, ...SILLY]) { expect(THICK[k]).toBeGreaterThan(0); expect(NAMES[k]).toBeTruthy(); }
  });
  it('names silly plates nicely', () => {
    expect(twistName(3, 'duck')).toBe('Quacking cheeseburger');
    expect(twistName(1, 'half')).toBe("Half-made s'more");
  });
});

describe('fairness', () => {
  /** Everything the kitchen sends in `dishes` orders when each ingredient is caught, whatever the plate does. */
  const schedule = (seed: number, dishes: number, easy: boolean) => {
    const s = createGame({ seed, easy });
    const all = new Map<number, Item>();
    let worst = 0;
    start(s);
    while (s.phase === 'playing' && s.served.length < dishes) {
      const due = s.items.find((i) => !i.gone && !i.judged && i.land <= s.time + 2 * STEP);
      // Oracle: be under the right thing, or well away from everything else.
      s.x = s.target = due && isRight(s, due) ? due.x : -999;
      advance(s, TICK);
      for (const i of s.items) if (!all.has(i.id)) all.set(i.id, { ...i });
      worst = Math.max(worst, s.items.filter((i) => !i.gone).length);
      const slots = s.items.map((i) => i.slot);
      if (new Set(slots).size !== slots.length) throw new Error(`seed ${seed}: two things share a view`);
    }
    expect(s.giggles).toBe(0);
    return { items: [...all.values()].sort((a, b) => a.land - b.land), worst };
  };

  it('an independent search finds a way to catch every ingredient and touch nothing wrong, at half the plate\'s speed', () => {
    const G = 2; // grid in world units
    const n = Math.floor((WORLD.maxX - WORLD.minX) / G) + 1;
    let checked = 0;
    for (const easy of [false, true]) for (let seed = 1; seed <= 40; seed++) {
      const { items } = schedule(seed, easy ? 6 : 50, easy);
      let can: boolean[] = Array(n).fill(false);
      can[(180 - WORLD.minX) / G] = true;
      let t = 0;
      for (const i of items) {
        const steps = Math.floor(((i.land - t) * WORLD.comfortSpeed) / G);
        t = i.land;
        // Grow the reachable set by that distance.
        let last = -1e9;
        const near = can.map((c, k) => { if (c) last = k; return k - last <= steps; });
        last = 1e9;
        for (let k = n - 1; k >= 0; k--) { if (can[k]) last = k; if (last - k <= steps) near[k] = true; }
        const right = i.offered || i.bonus;
        can = near.map((c, k) => {
          const dx = Math.abs(WORLD.minX + k * G - i.x);
          if (right) return c && dx <= WORLD.rightReach;
          return c && (i.kind === 'lid' || dx > WORLD.wrongReach);
        });
        if (!can.includes(true)) throw new Error(`easy ${easy}, seed ${seed}: impossible at ${i.kind} #${i.id}`);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20000);
  });

  it('a careful player who sees only the screen finishes the full 50-plate shift without one silly plate', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { s, events } = playBot({ seed, delay: 0.2, slop: 8, speed: 700, until: () => false });
      expect(s).toMatchObject({ phase: 'done', giggles: 0 }); expect(s.served).toHaveLength(WORLD.fullShift);
      if (events.includes('giggle') || events.includes('bell')) throw new Error(`seed ${seed}: silly plate after ${s.served.length}`);
    }
  });
  it('is forgiving: slow reactions, poor aim and a slower hand still reach 10 dishes', () => {
    let ok = 0;
    for (let seed = 1; seed <= 100; seed++) if (playBot({ seed, delay: 0.5, slop: 34, speed: 420, until: (g) => g.served.length >= 10 }).s.phase === 'playing') ok++;
    expect(ok).toBeGreaterThanOrEqual(95);
  });
  it('never leaves fewer than two of five columns free of wrong things in any row, and never disguises the right thing', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = createGame({ seed });
      start(s);
      s.served = Array(49).fill({ dish: 0, stars: 1, twist: null, layers: [] });
      for (let i = 0; i < 60 * 40; i++) {
        s.x = -999; s.target = -999; s.bell = 99;
        if (!advance(s, 1 / 60).includes('spawn')) continue;
        const newest = Math.max(...s.items.map((q) => q.id));
        const spawned = s.items.filter((q) => q.id > newest - 5 && Math.abs(progressOf(s, q)) < 0.12);
        expect(spawned.filter((q) => !isRight(s, q) && !q.offered).length).toBeLessThanOrEqual(3);
        spawned.filter((q) => !q.offered).forEach((q) => expect(q.kind).not.toBe(needed(s)));
      }
    }
  });
  it('the bell leaves twice the time a clean run needs, and never under one and a half times', () => {
    for (let served = 0; served < 80; served++) for (const d of DISHES) {
      const l = levelFor(served, false);
      expect(bellFor(d.steps.length, served)).toBeGreaterThanOrEqual((served <= 14 ? 2 : 1.5) * (l.fall + l.interval * d.steps.length));
    }
  });
  it('gets harder, then levels off, and leaves time to see things coming', () => {
    expect(levelFor(5, false).fall).toBeLessThan(levelFor(0, false).fall);
    expect(levelFor(99, false)).toEqual(levelFor(50, false));
    expect(levelFor(99, false).fall).toBeGreaterThan(1.1);
    expect(levelFor(9, true)).toEqual(levelFor(0, true));
  });
});

describe('catching', () => {
  it('builds a dish in order and serves it', () => {
    const s = quiet();
    expect(feed(s, 'toast', 'butter')).toEqual(['neat', 'catch', 'neat', 'catch']);
    expect(needed(s)).toBe('egg');
    expect(feed(s, 'egg')).toContain('serve');
    expect(s.served).toEqual([{ dish: 0, stars: 3, twist: null, layers: ['toast', 'butter', 'egg'] }]);
  });
  it('right food out of order counts as a mistake', () => {
    const s = quiet();
    expect(feed(s, 'egg')).toEqual(['wrong']);
    expect(s).toMatchObject({ step: 0, streak: 0, clean: false });
  });
  it('is generous with right food and strict only on a real hit with wrong things', () => {
    for (const [kind, dx, hit] of [['toast', 40, true], ['toast', 50, false], ['duck', 20, true], ['duck', 30, false]] as const) {
      const s = quiet(); drop(s, kind, { x: s.x + dx }); run(s, 0.4);
      expect(s.layers.length > 0).toBe(hit);
    }
  });
  it('a hair late still catches; a clear miss sends the ingredient again and resets the streak', () => {
    const s = quiet({ x: 100, target: 100, streak: 7 }); drop(s, 'toast', { x: 200 });
    run(s, 0.05); slide(s, 60); run(s, 0.1); expect(s.step).toBe(1);
    const m = quiet({ streak: 7, offer: 1 }); drop(m, 'toast', { x: m.x + 130 });
    expect(run(m, 0.4)).toContain('miss');
    expect(m).toMatchObject({ offer: 0, streak: 0, clean: false });
  });
  it('things that are not wanted can be let past for free', () => {
    const s = quiet({ streak: 4 }); drop(s, 'cactus', { x: s.x + 100 });
    expect(run(s, 0.5)).toEqual([]);
    expect(s).toMatchObject({ streak: 4, clean: true, giggles: 0 });
  });
});

describe('mistakes', () => {
  it('a tap tosses a mistake but only flips right food', () => {
    const s = quiet(); feed(s, 'toast', 'duck');
    const pile = s.pile;
    expect(toss(s)).toEqual(['toss']); expect(s.layers).toHaveLength(1); expect(s.pile).toBeLessThan(pile);
    expect(toss(s)).toEqual(['flip']); expect(s.layers).toHaveLength(1);
    feed(s, 'butter', 'egg'); expect(s.served[0]).toMatchObject({ twist: null, stars: 1 }); expect(s.giggles).toBe(0);
  });
  it('a buried mistake makes the plate silly and costs one giggle', () => {
    const s = quiet(); feed(s, 'toast', 'duck', 'butter', 'egg');
    expect(s.served[0]).toMatchObject({ twist: 'duck', stars: 0 }); expect(s.giggles).toBe(1);
  });
  it('names the twist by what is on the plate', () => {
    const l = (kind: Kind, right: boolean) => ({ id: 1, kind, right });
    expect(twistOf([l('toast', true)], true)).toBeNull();
    expect(twistOf([l('toast', true)], false)).toBe('half');
    expect(twistOf([l('egg', false)], true)).toBe('mixed');
    expect(twistOf([l('egg', false), l('sock', false)], false)).toBe('sock');
    expect(isSilly('sock')).toBe(true); expect(isSilly('egg')).toBe(false);
  });
  it('three wrong things send the plate out, and so does the bell', () => {
    const s = quiet(); expect(feed(s, 'duck', 'sock', 'hat')).toContain('serve');
    const b = quiet({ bell: 0.1 }); expect(run(b, 0.3)).toEqual(['bell', 'giggle', 'serve']); expect(b.served[0].twist).toBe('half');
  });
  it('a silver lid bounces one wrong thing', () => {
    const s = quiet(); expect(feed(s, 'lid', 'duck')).toEqual(['lid', 'bounce']);
    expect(s).toMatchObject({ lid: false, clean: true }); expect(s.layers).toHaveLength(0);
    expect(feed(s, 'duck')).toEqual(['wrong']);
  });
  it('three giggles end the shift after the last plate has gone out', () => {
    const s = quiet({ giggles: 2, bell: 0.05 }); const e = run(s, 1); expect(e).not.toContain('over');
    expect(run(s, 1)).toContain('over'); expect(s.phase).toBe('over'); expect(run(s, 1)).toEqual([]);
  });
  it('three perfect plates in a row settle a giggle', () => {
    const s = quiet({ giggles: 2, perfectRun: 2 });
    expect(feed(s, 'toast', 'butter', 'egg')).toContain('settle'); expect(s.giggles).toBe(1);
  });
});

describe('scoring', () => {
  it('raises the multiplier every five catches, up to five', () => {
    expect([0, 4, 5, 24, 400].map((streak) => multiplier(quiet({ streak })))).toEqual([1, 1, 2, 5, 5]);
  });
  it('pays more when centred', () => {
    const a = quiet(); drop(a, 'toast'); run(a, 0.2); const b = quiet(); drop(b, 'toast', { x: b.x + 30 }); run(b, 0.2);
    expect([a.score, b.score]).toEqual([15, 10]);
  });
  it('gives three stars for perfect and quick, two for perfect, one for done, none for silly', () => {
    const stars = (over: Partial<GameState>, ...k: Kind[]) => { const s = quiet(over); feed(s, ...k); return s.served[0].stars; };
    expect(stars({}, 'toast', 'butter', 'egg')).toBe(3);
    expect(stars({ bell: 5, bellMax: 20 }, 'toast', 'butter', 'egg')).toBe(2);
    expect(stars({ clean: false }, 'toast', 'butter', 'egg')).toBe(1);
    expect(stars({}, 'toast', 'butter', 'sock', 'egg')).toBe(0);
  });
  it('serves a cherry shower every fourth plate, with nothing wrong in it', () => {
    const s = createGame({ seed: 5 }); start(s);
    s.served = Array(3).fill({ dish: 0, stars: 1, twist: null, layers: [] }); s.nextRow = 1e9; s.dish = 0;
    feed(s, 'toast', 'butter', 'egg'); expect(run(s, 1.6)).toContain('wave');
    const sent = new Set<number>();
    while (s.stage === 'wave') { s.items.forEach((i) => { expect(i.bonus).toBe(true); sent.add(i.id); }); advance(s, 1 / 60); }
    expect(sent.size).toBe(WORLD.waveDrops); expect(s.stage).toBe('cook');
  });
});

describe('easy mode', () => {
  it('always finishes: six orders, no bell, and laughing never ends it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame({ seed, easy: true }); start(s); const e: GameEvent[] = [];
      // The worst player there is: catches every wrong thing on purpose.
      for (let i = 0; i < 60 * 900 && s.phase === 'playing'; i++) {
        const w = s.items.find((q) => !q.judged && !q.gone && !isRight(s, q)) ?? s.items.find((q) => !q.judged && !q.gone);
        if (w) slide(s, w.x - s.target);
        e.push(...advance(s, 1 / 60));
      }
      expect(s.phase).toBe('done'); expect(s.served).toHaveLength(6); expect(e).not.toContain('over'); expect(e).not.toContain('bell');
    }
  });
});

describe('session', () => {
  it('waits for the first touch, and pausing freezes everything', () => {
    const s = createGame({ seed: 2 }); expect(run(s, 1)).toEqual([]);
    slide(s, 5); run(s, 1); pause(s); const frozen = JSON.stringify(s);
    run(s, 5); slide(s, 40); expect(toss(s)).toEqual([]); expect(JSON.stringify(s)).toBe(frozen);
    resume(s); run(s, 0.1); expect(JSON.stringify(s)).not.toBe(frozen);
  });
  it('the same seed and inputs give the same shift at any frame rate', () => {
    const at = (fps: number) => { const s = createGame({ seed: 42 }); start(s); for (let i = 0; i < fps * 6; i++) advance(s, 1 / fps); return s.items.map((i) => [i.id, i.kind, i.x]); };
    expect(at(30)).toEqual(at(60)); expect(at(60)).toEqual(at(120)); expect(at(60).length).toBeGreaterThan(1);
  });
  it('a long stall does not skip ahead', () => {
    const s = createGame({ seed: 2 }); start(s); advance(s, 30); expect(s.time).toBeLessThan(0.11);
  });
  it('keeps the plate on screen', () => {
    const s = quiet(); slide(s, 9999); run(s, 1); expect(s.x).toBe(WORLD.maxX); slide(s, -9999); run(s, 1); expect(s.x).toBe(WORLD.minX);
  });
  it('orders dishes the cookbook is missing more often', () => {
    const count = (wanted: number[]) => { let n = 0; for (let seed = 1; seed <= 200; seed++) if (createGame({ seed, wanted }).dish === 3) n++; return n; };
    expect(count([3])).toBeGreaterThan(count([]) * 1.6);
  });
  it('the home screen cook keeps going', () => {
    const s = createGame({ seed: 3, mode: 'demo' });
    for (let i = 0; i < 60 * 180; i++) { autopilot(s); advance(s, 1 / 60); }
    expect(s.phase).toBe('playing'); expect(s.served.length).toBeGreaterThan(8);
  });
});

describe('tutorial', () => {
  it('cannot be failed by doing nothing, and sends each thing again', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' }); start(s); s.target = WORLD.maxX;
    expect(run(s, 30).filter((e) => e === 'spawn').length).toBeGreaterThan(5); expect(s).toMatchObject({ phase: 'playing', lesson: 0 });
  });
  it('teaches catch, order and toss, then finishes', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' }); start(s); const seen = [0];
    for (let i = 0; i < 60 * 60 && s.phase === 'playing'; i++) {
      const w = s.items.find((q) => !q.judged && !q.gone); if (w) slide(s, w.x - s.target);
      if (s.lesson === 3 && i % 90 === 0) toss(s);
      advance(s, 1 / 60); if (seen[seen.length - 1] !== s.lesson) seen.push(s.lesson);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, LESSONS]); expect(s.phase).toBe('done');
  });
});
