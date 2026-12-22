import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { DISHES, THICK, type Kind } from '../engine/menu';
import { PLATES } from '../engine/meta';
import art from './art.json';
import { C } from './theme';

/*
 * All drawings live in art.json as plain shapes, so the app and scripts/make_art.py use the same ones:
 * ["p", path, fill, outline], ["e", cx, cy, rx, ry, fill, outline], ["r", x, y, w, h, radius, fill, outline], ["l", path, colour, width].
 */
type Shape = (string | number)[];
const INK = art.ink;
export const Shapes = memo(function Shapes({ of }: { of: Shape[] }) {
  return (
    <>
      {of.map((s, i) => {
        const rim = (w: string | number) => (w ? { stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const } : null);
        if (s[0] === 'p') return <Path key={i} d={s[1] as string} fill={s[2] as string} {...rim(s[3])} />;
        if (s[0] === 'e') return <Ellipse key={i} cx={s[1]} cy={s[2]} rx={s[3]} ry={s[4]} fill={s[5] as string} {...rim(s[6])} />;
        if (s[0] === 'r') return <Rect key={i} x={s[1]} y={s[2]} width={s[3]} height={s[4]} rx={s[5]} fill={s[6] as string} {...rim(s[7])} />;
        return <Path key={i} d={s[1] as string} fill="none" stroke={s[2] as string} strokeWidth={s[3]} strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </>
  );
});
const food = art.food as unknown as Record<Kind, Shape[]>;
const plates = art.plates as unknown as Record<string, Shape[]>;
const gus = art.gus as unknown as Record<string, Shape[]>;
const regulars = art.regulars as unknown as Record<string, Record<'face' | 'open' | 'laugh', Shape[]>>;

/** One ingredient or silly thing. The drawing stands on the bottom edge of a box 106 wide and 86 high. */
export const Food = memo(function Food({ kind, size, centred = false }: { kind: Kind; size: number; centred?: boolean }) {
  // Flat things sit low in their box; as an icon they are moved to the middle.
  const y = !centred ? -5 : THICK[kind] <= 14 && kind !== 'cherry' && kind !== 'sock' && kind !== 'lid' ? 16 : 5;
  return <Svg width={size} height={(size * 86) / 106} viewBox={`-3 ${y} 106 86`}><Shapes of={food[kind]} /></Svg>;
});
export const Plate = memo(function Plate({ skin, width }: { skin: number; width: number }) {
  return <Svg width={width} height={(width * 44) / 150} viewBox="-12 -2 150 44"><Shapes of={plates[PLATES[skin].id]} /></Svg>;
});

/** Where the bottom of each layer sits; one extra entry for the top of the pile. */
export function baseHeights(layers: Kind[]): number[] {
  const at = [0];
  for (const k of layers) at.push(at[at.length - 1] + THICK[k]);
  return at;
}

/** A finished plate, exactly as it was stacked. `outline` draws a dish that is still a secret. */
export const Dish = memo(function Dish({ layers, size, skin = 0, outline = false, snug = false }: { layers: Kind[]; size: number; skin?: number; outline?: boolean; snug?: boolean }) {
  const at = baseHeights(layers);
  const pile = layers.map((k, i) => <G key={i} transform={`translate(28 ${-at[i] - 51.2}) scale(0.64)`}><Shapes of={food[k]} /></G>);
  const top = Math.max(snug ? 0 : 76, at[layers.length] + 34);
  const wide = snug ? 132 : 56 + top;
  return (
    <Svg width={size} height={(size * (top + 40)) / wide} viewBox={`${60 - wide / 2} ${-top} ${wide} ${top + 40}`} opacity={outline ? 0.22 : 1}>
      <Shapes of={plates[PLATES[skin].id]} /><G transform="translate(0 11)">{pile}</G>
    </Svg>
  );
});

export type Mood = 'eyes' | 'happy' | 'oops';
export const GUS = { left: -10, width: 140, height: 162 };
const gusBox = `${GUS.left} 0 ${GUS.width} ${GUS.height}`;
export const GusBody = memo(function GusBody({ width, mood }: { width: number; mood: Mood }) {
  return (
    <Svg width={width} height={(width * GUS.height) / GUS.width} viewBox={gusBox}>
      <Shapes of={gus.body} /><Shapes of={gus.cap} /><Shapes of={gus.face} /><Shapes of={gus[mood]} />
    </Svg>
  );
});
/** Drawn in front of the plate, so his paws hold it. */
export const GusArms = memo(function GusArms({ width }: { width: number }) {
  return <Svg width={width} height={(width * GUS.height) / GUS.width} viewBox={gusBox}><Shapes of={gus.arms} /></Svg>;
});

const NAMES = Object.keys(regulars);
/** One of the diner's regulars. They take turns ordering. */
export const Regular = memo(function Regular({ index, size, laughing = false }: { index: number; size: number; laughing?: boolean }) {
  const r = regulars[NAMES[index % NAMES.length]];
  return <Svg width={size} height={size} viewBox="-3 -4 86 86"><Shapes of={r.face} /><Shapes of={r[laughing ? 'laugh' : 'open']} /></Svg>;
});

const STAR = 'M12 2.4 L14.9 8.7 L21.8 9.5 L16.7 14.2 L18.1 21 L12 17.6 L5.9 21 L7.3 14.2 L2.2 9.5 L9.1 8.7 Z';
export function Stars({ earned, size = 22, total = 3 }: { earned: number; size?: number; total?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: size * 0.12 }} accessible accessibilityLabel={`${earned} of ${total} stars`}>
      {Array.from({ length: total }, (_, i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <Path d={STAR} fill={i < earned ? C.butter : 'none'} stroke={i < earned ? C.ink : C.off} strokeWidth={1.8} strokeLinejoin="round" strokeDasharray={i < earned ? undefined : '2.5 2.5'} />
        </Svg>
      ))}
    </View>
  );
}
export const CherryArt = ({ size }: { size: number }) => <Svg width={size} height={size} viewBox="22 12 74 72"><Shapes of={food.cherry} /></Svg>;

/** A giggle on the meter: a laughing face once used up, a calm outline before. */
export function Giggle({ on, size }: { on: boolean; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10.4} fill={on ? C.butter : '#FFFFFF22'} stroke={on ? C.ink : C.paper} strokeWidth={1.8} />
      {on ? <><Path d="M5.6 10 Q7.6 6.6 9.8 10 M14.2 10 Q16.4 6.6 18.4 10" fill="none" stroke={C.ink} strokeWidth={1.9} strokeLinecap="round" /><Path d="M6 13 H18 Q17 19.4 12 19.4 Q7 19.4 6 13Z" fill={C.cherry} stroke={C.ink} strokeWidth={1.4} /></>
        : <Path d="M8 9.4 v.1 M16 9.4 v.1 M8.4 15.4 H15.6" fill="none" stroke={C.paper} strokeWidth={2.4} strokeLinecap="round" />}
    </Svg>
  );
}
export const dishLayers = (i: number): Kind[] => DISHES[i].steps;
