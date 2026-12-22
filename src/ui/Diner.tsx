import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Checks } from './Checks';
import { C } from './theme';

/** The view through the window, from breakfast to late supper. */
const SKIES = [
  { sky: '#FFE0A8', far: '#F4BE86', near: '#DB9A74', sun: '#FFF7DC' },
  { sky: '#C5E9F2', far: '#9FD3C3', near: '#76BBA4', sun: '#FFF3B8' },
  { sky: '#FFBE9A', far: '#E48E86', near: '#BF6C7D', sun: '#FFE6A0' },
  { sky: '#7F8FCB', far: '#6474B4', near: '#4F5C99', sun: '#FFF9E2' },
];
export const SKY_COUNT = SKIES.length;

const Sky = memo(function Sky({ index, width, height }: { index: number; width: number; height: number }) {
  const c = SKIES[index];
  const sunX = [0.2, 0.5, 0.8, 0.74][index] * width;
  const sunY = [0.42, 0.2, 0.44, 0.22][index] * height;
  const r = Math.min(width, height) * 0.09;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Rect width={width} height={height} fill={c.sky} />
      <Circle cx={sunX} cy={sunY} r={r} fill={c.sun} />
      {index === 3 ? <><Circle cx={sunX - r * 0.45} cy={sunY - r * 0.2} r={r * 0.85} fill={c.sky} />{[[0.12, 0.16], [0.3, 0.3], [0.45, 0.1], [0.6, 0.34], [0.2, 0.46], [0.9, 0.42]].map(([x, y], i) => <Circle key={i} cx={x * width} cy={y * height} r={2.4} fill={c.sun} />)}</> : null}
      <Path d={`M0 ${height * 0.7} Q${width * 0.18} ${height * 0.56} ${width * 0.36} ${height * 0.68} T${width * 0.72} ${height * 0.64} T${width} ${height * 0.7} V${height} H0 Z`} fill={c.far} />
      <Path d={`M0 ${height * 0.84} Q${width * 0.3} ${height * 0.72} ${width * 0.55} ${height * 0.82} T${width} ${height * 0.78} V${height} H0 Z`} fill={c.near} />
      {[0.1, 0.27, 0.42].map((x, i) => { // telegraph poles along the road
        const y = height * (0.79 - i * 0.012);
        const h = height * (0.15 - i * 0.04);
        return <Path key={i} d={`M${x * width} ${y} v${-h} m${-h * 0.2} ${h * 0.14} h${h * 0.4}`} stroke={c.near} strokeWidth={4 - i} strokeLinecap="round" fill="none" />;
      })}
      <G transform={`translate(${width * 0.76} ${height * 0.795}) scale(${Math.min(width, height) / 330})`}>
        <Path d="M-3 0 V-44 H3 V0 Z M-26 -44 H20 L32 -57 L20 -70 H-26 Z" fill={c.near} /><Path d="M-18 -57 H16 M9 -63 L16 -57 L9 -51" stroke={c.sky} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>
      {index < 3 ? <Path d={`M${width * 0.6} ${height * 0.3} q8 -22 28 -14 q14 -20 32 -2 q22 -4 20 16 z`} fill="#FFFFFF" opacity={0.55} /> : null}
      <Path d={`M${width * 0.4} ${height} Q${width * 0.52} ${height * 0.9} ${width * 0.5} ${height * 0.82}`} fill="none" stroke={c.sky} strokeWidth={width * 0.02} strokeLinecap="round" />
    </Svg>
  );
});
function SkyLayer({ index, time, width, height }: { index: number; time: SharedValue<number>; width: number; height: number }) {
  // Each later sky fades in over the one before it.
  const style = useAnimatedStyle(() => ({ opacity: index === 0 ? 1 : interpolate(time.value, [index - 1, index], [0, 1], 'clamp') }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Sky index={index} width={width} height={height} /></Animated.View>;
}

/** Teal diner wall with a big window, and a checkerboard band where it meets the counter. */
export const Wall = memo(function Wall({ width, top, counterY, scale, time }: { width: number; top: number; counterY: number; scale: number; time: SharedValue<number> }) {
  const band = 34 * scale;
  const w = Math.min(width - 28 * scale, 520 * scale);
  const h = counterY - top - band - 34 * scale;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.mint }]}>
      <View style={{ position: 'absolute', left: (width - w) / 2, top: top - 30, width: w, height: h + 34, borderRadius: 26 * scale, borderWidth: 3, borderColor: C.ink, backgroundColor: C.chrome, padding: 6 * scale }}>
        <View style={{ flex: 1, borderRadius: 19 * scale, overflow: 'hidden', borderWidth: 2, borderColor: C.chromeDark }}>
          {SKIES.map((_, i) => <SkyLayer key={i} index={i} time={time} width={w - 12 * scale - 10} height={h + 24 - 12 * scale} />)}
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: '16%', width: 14 * scale, backgroundColor: '#FFFFFF', opacity: 0.16, transform: [{ skewX: '-14deg' }] }} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: counterY - band, height: band, borderTopWidth: 3, borderColor: C.ink, opacity: 0.75 }}><Checks width={width} height={band} size={band / 2} b={C.teal} a={C.mint} /></View>
    </View>
  );
});

/** The counter Gus stands behind: chrome edge, then checkerboard down to the floor. */
export const Counter = memo(function Counter({ width, height, y, scale }: { width: number; height: number; y: number; scale: number }) {
  const edge = 20 * scale;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: y, height: height - y }}>
      <View style={{ height: edge, backgroundColor: C.chrome, borderTopWidth: 3, borderBottomWidth: 3, borderColor: C.ink, justifyContent: 'space-evenly' }}>
        <View style={{ height: 3 * scale, backgroundColor: C.white }} /><View style={{ height: 2 * scale, backgroundColor: C.chromeDark }} />
      </View>
      <Checks width={width} height={Math.max(1, height - y - edge)} size={24 * scale} b="#E9D3AC" />
    </View>
  );
});
