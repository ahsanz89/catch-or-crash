import React, { memo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { C } from './theme';

/** Diner checkerboard, drawn as one path of squares. */
export const Checks = memo(function Checks({ width, height, size, a = C.paper, b = C.cherry }: { width: number; height: number; size: number; a?: string; b?: string }) {
  let d = '';
  for (let y = 0; y * size < height; y++) for (let x = y % 2; x * size < width; x += 2) d += `M${x * size} ${y * size}h${size}v${size}h${-size}z`;
  return <Svg width={width} height={height}><Rect width={width} height={height} fill={a} /><Path d={d} fill={b} /></Svg>;
});

/** A striped awning with a scalloped edge. */
export const Awning = memo(function Awning({ width, height }: { width: number; height: number }) {
  const n = Math.max(8, Math.round(width / 40));
  const w = width / n;
  const drop = height - w / 2;
  return (
    <Svg width={width} height={height + 3}>
      {Array.from({ length: n }, (_, i) => (
        <Path key={i} d={`M${i * w} -4 V${drop} A${w / 2} ${w / 2} 0 0 0 ${(i + 1) * w} ${drop} V-4 Z`} fill={i % 2 ? C.paper : C.cherry} stroke={C.ink} strokeWidth={2.5} />
      ))}
    </Svg>
  );
});
