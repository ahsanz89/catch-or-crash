import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { ZoomIn, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DISHES, NAMES } from '../engine/menu';
import type { Hud } from '../game/GameView';
import { useApp } from '../state/AppState';
import { Food, Regular } from './Art';
import { Awning } from './Checks';
import { Icon } from './kit';
import { C, F } from './theme';

const AWNING = 30;
/** Sizes of the order rail at the top of the screen; bigger on tablets. */
export function useRail() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const k = Math.max(0.82, Math.min(1.5, width / 390, height / 780));
  const bar = insets.top + 8 + 50;
  return { k, bar, ticketTop: bar + 6, bottom: bar + 6 + 102 * k + 6, top: bar + 6 + 102 * k + 6 + AWNING };
}

/** The panel the orders hang on, with the awning food drops from. It hides new food until it is ready to be seen. */
export function Rail({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const r = useRail();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
      <View pointerEvents="none" style={{ height: r.bottom, backgroundColor: C.teal, borderBottomWidth: 3, borderColor: C.ink }} />
      <View pointerEvents="none" style={{ marginTop: -3 }}><Awning width={width} height={AWNING} /></View>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>{children}</View>
    </View>
  );
}

/** The recipe card: what to catch, in order. Done items are ticked, the next one is framed and larger. */
export function Ticket({ hud, bell }: { hud: Hud; bell?: SharedValue<number> }) {
  const { k, ticketTop } = useRail();
  const { width } = useWindowDimensions();
  const { calm } = useApp();
  const dish = DISHES[hud.dish];
  const n = dish.steps.length;
  const cardW = Math.min(width - 20, 500 * k);
  const chip = Math.min(52 * k, (cardW - 62 * k - 26) / (n + 0.25));
  const next = hud.step < n ? NAMES[dish.steps[hud.step]] : null;
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: bell ? bell.value : 0 }] }));
  const wave = hud.stage === 'wave';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: ticketTop, alignItems: 'center' }}>
      <Animated.View key={hud.served.length + (wave ? 'w' : '')} entering={calm ? undefined : ZoomIn.duration(180)} style={[s.card, { width: cardW, height: 102 * k }]}
        accessible accessibilityLiveRegion="polite" accessibilityLabel={wave ? 'Cherry shower. Catch them all.' : `${dish.name}. ${next ? `Next: ${next}` : 'Ready'}`}>
        <View style={{ width: 58 * k, alignItems: 'center', justifyContent: 'center' }}><Regular index={hud.served.length} size={56 * k} laughing={wave} /></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.display, fontSize: 18 * k, lineHeight: 26 * k, color: C.cherry, paddingRight: 4 }}>{wave ? 'Cherry shower!' : dish.name}</Text>
            {next && !wave ? <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 13 * k, color: C.ink, flexShrink: 1 }}>{next}</Text> : null}
          </View>
          {wave ? <Text allowFontScaling={false} style={{ fontFamily: F.bold, fontSize: 16 * k, color: C.ink, marginTop: 8 * k }}>On the house. Catch them all!</Text> : (
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 56 * k, gap: 1 }}>
              {dish.steps.map((food, i) => {
                const done = i < hud.step;
                const now = i === hud.step;
                return (
                  <View key={i} style={[s.chip, { width: now ? chip * 1.2 : chip, height: now ? 52 * k : 42 * k, borderColor: now ? C.cherry : 'transparent', backgroundColor: now ? C.white : 'transparent' }]}>
                    <View style={{ opacity: done ? 0.3 : 1 }}><Food centred kind={food} size={Math.min((now ? 60 : 43) * k, chip * (now ? 1.1 : 0.96))} /></View>
                    {done ? <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Icon name="check" size={24 * k} color={C.good} /></View> : null}
                  </View>
                );
              })}
            </View>
          )}
          {bell && !wave ? <View style={s.bell}><Animated.View style={[s.fill, fill]} /></View> : null}
        </View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 6, backgroundColor: C.paper, borderRadius: 14, borderWidth: 3, borderColor: C.ink, paddingHorizontal: 7, paddingVertical: 2 },
  chip: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderRadius: 12 },
  bell: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: '100%', width: '100%', borderRadius: 4, backgroundColor: C.teal, transformOrigin: 'left' },
});
