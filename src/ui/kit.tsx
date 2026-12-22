import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state/AppState';
import { C, F, SHAPE, text } from './theme';

const ICONS = {
  pause: 'M7 4h4v16H7z M14 4h4v16h-4z',
  back: 'M15 4 L7 12 L15 20',
  gear: 'M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 4.5v5 M8 14.5v5',
  play: 'M7 4 L20 12 L7 20 Z',
  check: 'M4 12 L10 18 L20 6',
};
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 24, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  const solid = name === 'pause' || name === 'play';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill={solid ? color : 'none'} stroke={color} strokeWidth={solid ? 1.5 : 3.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const KINDS = {
  primary: { face: C.cherry, label: C.paper, line: C.paper },
  action: { face: C.teal, label: C.paper, line: C.paper },
  /** For use on a card, where plain would blend in. */
  soft: { face: C.paperDim, label: C.ink, line: C.cherry },
  plain: { face: C.paper, label: C.ink, line: C.cherry },
};

/** An enamel sign: cocoa rim, colour, and a thin painted line just inside the edge. Pressing pushes it in. */
export function Button({ label, detail, onPress, kind = 'plain', big, small, disabled, style, children }: {
  label: string; detail?: string; onPress: () => void; kind?: keyof typeof KINDS; big?: boolean; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode;
}) {
  const { play, tapHaptic } = useApp();
  const { width } = useWindowDimensions();
  const k = KINDS[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${label}, ${detail}` : label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPressIn={tapHaptic} onPress={() => { play('tap'); onPress(); }}
      style={({ pressed }) => [s.sign, { backgroundColor: k.face, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] }, style]}>
      <View style={[s.face, small ? { paddingHorizontal: 0 } : null, { borderColor: k.line, minHeight: big ? 64 : 46 }]}>
        {children}
        <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={{ fontFamily: F.display, fontSize: big ? 30 : small ? (width < 350 ? 12.5 : 14.5) : 17, lineHeight: big ? 42 : 24, color: k.label, paddingRight: 3, textAlign: 'center' }}>{label}</Text>
        {detail ? <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.bold, fontSize: 13, color: k.label }}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { play, tapHaptic } = useApp();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPressIn={tapHaptic} onPress={() => { play('tap'); onPress(); }}
      style={({ pressed }) => [s.icon, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Icon name={icon} />
    </Pressable>
  );
}

export const Card = ({ children, style, inner }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}><View style={[s.cardIn, inner]}>{children}</View></View>;

export function Bar({ value, target, color, track }: { value: number; target: number; color?: string; track?: string }) {
  const done = value >= target;
  return (
    <View style={[s.track, track ? { backgroundColor: track } : null]}>
      <View style={{ width: `${Math.min(100, (value / target) * 100)}%`, height: '100%', borderRadius: 5, backgroundColor: color ?? (done ? C.good : C.cherry) }} />
    </View>
  );
}

export function Toggle({ label, detail, value, onChange }: { label: string; detail: string; value: boolean; onChange: (v: boolean) => void }) {
  const { play, tapHaptic } = useApp();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} style={s.row}
      onPress={() => { tapHaptic(); play('tap'); onChange(!value); }}>
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{label}</Text>
        <Text style={[text.body, { fontSize: 14, lineHeight: 19 }]}>{detail}</Text>
      </View>
      <View style={[s.switch, { backgroundColor: value ? C.good : C.off, alignItems: value ? 'flex-end' : 'flex-start' }]}>
        <View style={s.knob}>{value ? <Icon name="check" size={14} color={C.good} /> : null}</View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  sign: { borderRadius: SHAPE.button, borderWidth: SHAPE.rim, borderColor: C.ink, padding: 3 },
  face: { borderRadius: SHAPE.button - 6, borderWidth: SHAPE.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 4 },
  icon: { width: 48, height: 48, borderRadius: SHAPE.icon, borderWidth: SHAPE.rim, borderColor: C.ink, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  // A printed menu: cherry border with the paper showing round it.
  card: { backgroundColor: C.paper, borderRadius: SHAPE.card, borderWidth: SHAPE.rim, borderColor: C.ink, padding: 5 },
  cardIn: { borderRadius: SHAPE.card - 8, borderWidth: 2, borderColor: C.cherry, padding: 14 },
  track: { height: 10, borderRadius: 5, backgroundColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingVertical: 7 },
  switch: { width: 56, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', borderWidth: 2, borderColor: C.ink },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
});
