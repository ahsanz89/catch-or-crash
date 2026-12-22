import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useFrameCallback, useSharedValue, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { SLOTS, WORLD } from '../engine/config';
import { advance, autopilot, createGame, isSilly, multiplier, needed, pause, progressOf, resume, slide, toss } from '../engine/game';
import { type Kind } from '../engine/menu';
import type { GameEvent, GameState, Layer, Mode, Phase, Served } from '../engine/types';
import { baseHeights, Food, GUS, GusArms, GusBody, Plate, type Mood } from '../ui/Art';
import { Counter, SKY_COUNT, Wall } from '../ui/Diner';
import { C } from '../ui/theme';

export interface Hud {
  phase: Phase; stage: GameState['stage']; dish: number; step: number; layers: Layer[]; score: number; mult: number; giggles: number; lid: boolean;
  served: Served[]; perfects: number; streak: number; tosses: number; neats: number; cherries: number; lesson: number; x: number;
  /** What each reusable view shows. */
  slots: (Kind | null)[];
}
export interface GameHandle { pause(): void; resume(): void; restart(): void }
export interface Stage { scale: number; left: number; top: number; catchY: number; counterY: number }

/** Fits the kitchen between the awning (`top`) and the bottom `front` pixels, which stay counter. */
export function stageFor(width: number, height: number, top: number, front: number): Stage {
  const scale = Math.min(width / WORLD.width, (height - top - front) / 353);
  const counterY = height - Math.max(front, 58 * scale);
  return { scale, left: (width - WORLD.width * scale) / 2, top, counterY, catchY: counterY - 118 * scale };
}

export function toHud(s: GameState): Hud {
  'worklet';
  const slots: (Kind | null)[] = [];
  for (let i = 0; i < SLOTS; i++) slots.push(null);
  for (const i of s.items) if (!i.gone) slots[i.slot] = i.kind;
  return {
    phase: s.phase, stage: s.stage, dish: s.dish, step: s.step, layers: s.layers.map((l) => ({ ...l })), score: s.score, mult: multiplier(s), giggles: s.giggles,
    lid: s.lid, served: s.served.map((d) => ({ ...d })), perfects: s.perfects, streak: s.bestStreak, tosses: s.tosses, neats: s.neats, cherries: s.cherries,
    lesson: s.lesson, x: s.x, slots,
  };
}
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);
const FOOD_W = 66;
const FOOD_H = (FOOD_W * 86) / 106;
const PLATE_W = 117;
const PLATE_LIP = 9; // food stands this far below the plate's top edge
/** Tall piles rise a little; the rest of the height Gus takes up by crouching behind the counter. */
const RISE = 0.4;
/** Share of a move that reaches the plate: a thumb does not have to cross the whole screen. */
const GAIN = 1.3;

/**
 * Draws and runs the kitchen. The rules and every moving part run on the UI thread, so play stays
 * smooth while React is busy; React hears about it only when something happens (onEvents).
 */
export const GameView = forwardRef<GameHandle, {
  mode: Mode; easy?: boolean; wanted?: number[]; skin: number; calm: boolean; top: number; front: number;
  /** Receives the share of the bell that is left, every frame. */
  bell?: SharedValue<number>; onEvents?: (events: GameEvent[], hud: Hud) => void;
}>(function GameView({ mode, easy = false, wanted, skin, calm, top, front, bell, onEvents }, ref) {
  const { width, height } = useWindowDimensions();
  const st = stageFor(width, height, top, front);
  const { scale, left, catchY, counterY } = st;

  const initial = useMemo(() => createGame({ seed: newSeed(), mode, easy, wanted }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [slots, setSlots] = useState<(Kind | null)[]>(() => toHud(initial).slots);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [lid, setLid] = useState(false);
  const [mood, setMood] = useState<Mood>('eyes');
  const [flyers, setFlyers] = useState<{ id: number; kind: Kind; x: number }[]>([]);
  const game = useSharedValue<GameState>(initial);
  const frame = useSharedValue(0);
  const pile = useSharedValue(0);
  const land = useSharedValue(0);
  const flip = useSharedValue(0);
  const hop = useSharedValue(0);
  /** 0 while a dish is being built; runs to 1 as it is carried off, and stays there until its layers are cleared. */
  const away = useSharedValue(0);
  const time = useSharedValue(0);
  const lean = useSharedValue(0);
  const sparkAt = useSharedValue(0);
  const sparkT = useSharedValue(1);
  const known = useRef<Layer[]>([]);
  const nextFlyer = useRef(1);

  const report = useCallback((events: GameEvent[], hud: Hud) => {
    if (events.length === 0 || events.includes('spawn')) setSlots(hud.slots);
    const before = known.current;
    known.current = hud.layers;
    setLayers(hud.layers);
    setLid(hud.lid);
    if (events.includes('toss')) {
      const off = before[before.length - 1];
      if (off) setFlyers((f) => [...f.slice(-2), { id: nextFlyer.current++, kind: off.kind, x: hud.x }]);
    }
    if (events.includes('bounce')) setFlyers((f) => [...f.slice(-2), { id: nextFlyer.current++, kind: 'lid', x: hud.x }]);
    const served = hud.served[hud.served.length - 1];
    if (events.includes('serve')) setMood(served?.twist ? 'oops' : 'happy');
    else if (events.includes('wrong')) setMood('oops');
    else if (events.some((e) => e === 'order' || e === 'catch' || e === 'toss' || e === 'wave') || events.length === 0) setMood(events.includes('wave') ? 'happy' : 'eyes');
    onEvents?.(events, hud);
  }, [onEvents]);

  useEffect(() => { onEvents?.([], toHud(initial)); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- shows the first ticket

  useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    const s = game.value;
    if (s.phase !== 'playing') return;
    const dt = Math.min(0.1, (timeSincePreviousFrame ?? 16) / 1000);
    const before = s.x;
    const events = s.mode === 'demo' ? autopilot(s) : [];
    for (const e of advance(s, dt)) events.push(e);
    if (s.mode === 'demo') { s.giggles = 0; if (s.served.length > 8) s.served = s.served.slice(-2); }
    frame.value += 1;
    // Eased here rather than with springs, so the pile, Gus and the falling food always agree.
    pile.value += ((s.stage === 'serve' ? pile.value : s.pile) - pile.value) * Math.min(1, dt * 16);
    lean.value += (Math.max(-1, Math.min(1, (s.x - before) / Math.max(dt, 0.004) / 700)) - lean.value) * Math.min(1, dt * 12);
    bell?.set(s.stage === 'cook' ? Math.max(0, s.bell / s.bellMax) : 0);
    if (events.length === 0) return;
    for (const e of events) {
      if (e === 'catch' || e === 'wrong') {
        land.value = withSequence(withTiming(1, { duration: 55 }), withSpring(0, { damping: 18, stiffness: 300 }));
      }
      if (e === 'flip') flip.value = withSequence(withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) }));
      if (e === 'serve') {
        hop.value = withSequence(withTiming(-0.5, { duration: 120 }), withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 20, stiffness: 260 }));
        away.value = withTiming(1, { duration: 1150, easing: Easing.in(Easing.cubic) });
        time.value = withTiming(Math.min(SKY_COUNT - 1, s.served.length / 4), { duration: calm ? 0 : 2600 });
      }
      if (!calm && (e === 'neat' || e === 'cherry' || e === 'lid')) {
        sparkAt.value = s.x;
        sparkT.value = 0;
        sparkT.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
      }
    }
    scheduleOnRN(report, events, toHud(s));
  });

  // The old dish stays hidden until React has cleared it.
  useEffect(() => { if (layers.length === 0) away.set(0); }, [layers.length, away]);

  useImperativeHandle(ref, () => ({
    pause: () => scheduleOnUI(() => {
      'worklet';
      if (game.value.phase !== 'playing') return;
      pause(game.value);
      scheduleOnRN(report, [], toHud(game.value));
    }),
    resume: () => scheduleOnUI(() => { 'worklet'; resume(game.value); scheduleOnRN(report, [], toHud(game.value)); }),
    restart: () => {
      const seed = newSeed();
      scheduleOnUI(() => {
        'worklet';
        game.value = createGame({ seed, mode, easy, wanted });
        pile.value = 0;
        time.value = withTiming(0, { duration: 300 });
        bell?.set(1);
        frame.value += 1;
        scheduleOnRN(report, [], toHud(game.value));
      });
    },
  }), [game, frame, pile, time, bell, mode, easy, wanted, report]);

  // A finger anywhere slides the plate; a short press that hardly moves is a toss.
  const touch = useRef({ x: 0, y: 0, last: 0, at: 0, moved: 0, single: true });
  const grant = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    touch.current = { x: pageX, y: pageY, last: pageX, at: Date.now(), moved: 0, single: true };
  };
  const move = (e: GestureResponderEvent) => {
    const t = touch.current;
    const { pageX, pageY, touches } = e.nativeEvent;
    if (touches.length > 1) { t.single = false; return; }
    if (!t.single) { t.single = true; t.last = pageX; t.moved = 99; return; } // back to one finger: carry on from here
    const dx = ((pageX - t.last) * GAIN) / scale;
    t.last = pageX;
    t.moved = Math.max(t.moved, Math.abs(pageX - t.x), Math.abs(pageY - t.y));
    scheduleOnUI(() => {
      'worklet';
      const starting = game.value.phase === 'ready';
      slide(game.value, dx);
      if (starting) scheduleOnRN(report, [], toHud(game.value));
    });
  };
  const release = () => {
    const t = touch.current;
    if (t.moved > 9 || Date.now() - t.at > 320) return;
    scheduleOnUI(() => {
      'worklet';
      const starting = game.value.phase === 'ready';
      const events = toss(game.value);
      if (events.includes('flip')) flip.value = withSequence(withTiming(1, { duration: 190 }), withTiming(0, { duration: 170 }));
      if (events.length > 0 || starting) scheduleOnRN(report, events, toHud(game.value));
    });
  };

  const gusW = (PLATE_W / 150) * GUS.width * scale;
  const unit = gusW / GUS.width;
  const plateW = PLATE_W * scale;
  const gusStyle = useAnimatedStyle(() => {
    void frame.value;
    return { transform: [{ translateX: left + game.value.x * scale }, { translateY: catchY + (pile.value * (1 - RISE) - hop.value * 9) * scale }, { rotate: `${lean.value * 5}deg` }] };
  });
  const bodyStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - land.value * 0.05 }, { scaleX: 1 + land.value * 0.03 }] }));
  const awayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(away.value, [0, 0.75, 0.98, 1], [1, 1, 0, 0]),
    transform: [{ translateY: (land.value * 3 - interpolate(away.value, [0, 1], [0, 70])) * scale }, { translateX: away.value * 60 * scale }, { scaleY: 1 - land.value * 0.1 }, { rotate: `${lean.value * -9}deg` }],
  }));
  const topStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -flip.value * 46 * scale }, { rotate: `${flip.value > 0 ? flip.value * 180 : 0}deg` }] }));

  const heights = baseHeights(layers.map((l) => l.kind));
  return (
    <View style={StyleSheet.absoluteFill} accessible={mode !== 'demo'} accessibilityLabel={mode === 'demo' ? undefined : 'Kitchen. Slide to move the plate. Tap to toss off a mistake.'}
      pointerEvents={mode === 'demo' ? 'none' : 'auto'} onStartShouldSetResponder={() => true} onResponderGrant={grant} onResponderMove={move} onResponderRelease={release}
      onResponderTerminationRequest={() => false}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Wall width={width} top={top} counterY={counterY} scale={scale} time={time} />
        {slots.map((kind, i) => <Falling key={i} slot={i} kind={kind} game={game} frame={frame} pile={pile} stage={st} hint={mode === 'tutorial' || easy} calm={calm} />)}

        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }, gusStyle]}>
          <Animated.View style={[{ position: 'absolute', left: -(60 - GUS.left) * unit, top: -3 * scale, width: gusW, height: (gusW * GUS.height) / GUS.width, transformOrigin: 'bottom' }, bodyStyle]}>
            <GusBody width={gusW} mood={mood} />
          </Animated.View>
          <View style={{ position: 'absolute', left: -plateW * (72 / 150), top: 0 }}><Plate skin={skin} width={plateW} /></View>
          <View style={{ position: 'absolute', left: -(60 - GUS.left) * unit, top: -3 * scale }}><GusArms width={gusW} /></View>
          <Animated.View style={[{ position: 'absolute', left: 0, top: PLATE_LIP * scale, width: 0, height: 0 }, awayStyle]}>
            {layers.map((l, i) => {
              const isTop = i === layers.length - 1;
              return (
                <Animated.View key={l.id} style={[{ position: 'absolute', left: (-FOOD_W / 2) * scale, top: -(heights[i] + FOOD_H) * scale, transformOrigin: '50% 85%' }, isTop ? topStyle : null]}>
                  <Food kind={l.kind} size={FOOD_W * scale} />
                </Animated.View>
              );
            })}
          </Animated.View>
          {lid ? <View style={{ position: 'absolute', left: 24 * scale, top: 30 * scale }}><Food kind="lid" size={34 * scale} /></View> : null}
        </Animated.View>

        <Counter width={width} height={height} y={counterY} scale={scale} />
        {flyers.map((f) => <Flyer key={f.id} kind={f.kind} x={left + f.x * scale} y={catchY} scale={scale} calm={calm} />)}
        {!calm && Array.from({ length: 6 }, (_, i) => <Spark key={i} index={i} at={sparkAt} t={sparkT} left={left} y={catchY} scale={scale} />)}
      </View>
    </View>
  );
});

/** One reusable falling view. It only ever moves; what it shows changes while it is hidden behind the awning. */
const Falling = memo(function Falling({ slot, kind, game, frame, pile, stage, hint, calm }: {
  slot: number; kind: Kind | null; game: SharedValue<GameState>; frame: SharedValue<number>; pile: SharedValue<number>; stage: Stage; hint: boolean; calm: boolean;
}) {
  const { scale, left, top, catchY } = stage;
  const w = FOOD_W * scale;
  const h = FOOD_H * scale;
  const silly = kind !== null && isSilly(kind);
  const style = useAnimatedStyle(() => {
    void frame.value;
    const i = game.value.items.find((q) => q.slot === slot && !q.gone);
    if (!i) return { opacity: 0, transform: [{ translateX: -999 }, { translateY: 0 }, { rotate: '0deg' }] };
    const p = progressOf(game.value, i);
    const end = catchY + (PLATE_LIP - pile.value * RISE) * scale;
    // Food falls level. Silly things tumble, so they read as odd even at a glance.
    const turn = silly && !calm ? Math.sin(game.value.time * 5 + slot) * 20 : 0;
    return { opacity: p > 1.2 ? 0 : 1, transform: [{ translateX: left + i.x * scale - w / 2 }, { translateY: top + p * (end - top) - h }, { rotate: `${turn}deg` }] };
  });
  const ring = useAnimatedStyle(() => {
    void frame.value;
    const i = game.value.items.find((q) => q.slot === slot && !q.gone);
    return { opacity: i && !i.bonus && i.kind === needed(game.value) ? 1 : 0, transform: [{ scale: 1 + Math.sin(game.value.time * 7) * 0.05 }] };
  });
  const r = w * 1.16;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, style]}>
      {hint ? <Animated.View style={[{ position: 'absolute', left: (w - r) / 2, top: h * 0.62 - r / 2, width: r, height: r, borderRadius: r / 2, borderWidth: 4 * scale, borderColor: C.paper, backgroundColor: '#FFFFFF55' }, ring]} /> : null}
      {kind ? <View><Food kind={kind} size={w} /></View> : null}
    </Animated.View>
  );
});

/** A tossed mistake, or a used lid, spinning off to the side. */
function Flyer({ kind, x, y, scale, calm }: { kind: Kind; x: number; y: number; scale: number; calm: boolean }) {
  const t = useSharedValue(0);
  const side = x > 180 * scale ? -1 : 1;
  useEffect(() => { t.value = withTiming(1, { duration: 760, easing: Easing.linear }); }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value >= 1 ? 0 : 1,
    transform: [
      { translateX: x + (side * t.value * 190 - FOOD_W / 2) * scale },
      { translateY: y + (-FOOD_H - 260 * t.value + 520 * t.value * t.value) * scale },
      { rotate: `${calm ? 0 : side * t.value * 540}deg` },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, style]}><Food kind={kind} size={FOOD_W * scale} /></Animated.View>;
}

function Spark({ index, at, t, left, y, scale }: { index: number; at: SharedValue<number>; t: SharedValue<number>; left: number; y: number; scale: number }) {
  const angle = Math.PI + (index / 5) * Math.PI;
  const style = useAnimatedStyle(() => {
    const reach = 30 + 26 * t.value;
    return {
      opacity: t.value >= 1 ? 0 : 1 - t.value,
      transform: [{ translateX: left + (at.value + Math.cos(angle) * reach * 1.4) * scale }, { translateY: y + Math.sin(angle) * reach * scale }, { rotate: `${angle + Math.PI / 2}rad` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: -2.5 * scale, top: -7 * scale, width: 5 * scale, height: 14 * scale, borderRadius: 3 * scale, backgroundColor: C.butter, borderWidth: 1.5, borderColor: C.ink }, style]} />;
}
