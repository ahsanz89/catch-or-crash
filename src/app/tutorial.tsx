import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATCH_RATES } from '../audio/sounds';
import { LESSONS } from '../engine/game';
import type { GameEvent } from '../engine/types';
import { GameView, type GameHandle, type Hud } from '../game/GameView';
import { useApp } from '../state/AppState';
import { Dish, Giggle } from '../ui/Art';
import { Button, Card, Toggle } from '../ui/kit';
import { Rail, Ticket, useRail } from '../ui/Ticket';
import { C, text } from '../ui/theme';

/** Learn by doing: one real order that cannot go wrong. */
const TIPS = [
  { title: 'Slide to catch the toast', body: 'Put a finger anywhere and move it.' },
  { title: 'Next on the ticket: butter', body: 'Catch things in the order the ticket shows.' },
  { title: 'Uh-oh, a rubber duck', body: 'Catch it on purpose, just this once.' },
  { title: 'Now tap to toss it off', body: 'A quick tap flicks away the top mistake.' },
  { title: 'Finish with the egg', body: 'One more and the order is done.' },
];

export default function Tutorial() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const rail = useRail();
  const { progress, settings, setSettings, getProgress, setProgress, calm, play, buzz } = useApp();
  const game = useRef<GameHandle>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [missed, setMissed] = useState(false);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    setHud(h);
    for (const e of events) {
      if (e === 'lesson') setMissed(false);
      if (e === 'catch') { play('catch', CATCH_RATES[h.step - 1]); buzz('light'); }
      if (e === 'miss') setMissed(true);
      if (e === 'wrong') { play('silly'); buzz('heavy'); }
      if (e === 'toss' || e === 'flip') { play('toss'); buzz('light'); }
      if (e === 'serve') { play('bell'); buzz('success'); }
    }
  }, [play, buzz]);
  // Leaving the app pauses; coming back carries on at once, because nothing can go wrong here.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? game.current?.resume() : game.current?.pause()));
    return () => sub.remove();
  }, []);
  const go = () => { setProgress({ ...getProgress(), tutorialDone: true }); router.replace('/play'); };

  const lesson = hud?.lesson ?? 0;
  const done = hud?.phase === 'done';
  const tip = hud?.phase === 'ready' ? { title: 'Meet Gus', body: 'He cooks what the ticket says. Slide your finger to help him.' } : TIPS[lesson] ?? { title: 'Order up!', body: 'Lovely work.' };
  return (
    <View style={{ flex: 1 }}>
      <GameView ref={game} mode="tutorial" skin={progress.skin} calm={calm} top={rail.top} front={56 + insets.bottom} onEvents={onEvents} />
      <Rail>
        <View pointerEvents="box-none" style={[s.bar, { paddingTop: insets.top + 8 }]}>
          <View style={{ flexDirection: 'row', gap: 6, flex: 1 }} accessible accessibilityLabel={`Step ${Math.min(lesson + 1, LESSONS)} of ${LESSONS}`}>
            {TIPS.map((_, i) => <View key={i} style={[s.step, { backgroundColor: i < lesson ? C.butter : i === lesson ? C.paper : 'transparent' }]} />)}
          </View>
          {!done ? <Button label="Skip" onPress={go} style={{ minWidth: 84, marginTop: -3 }} /> : null}
        </View>
        {hud ? <Ticket hud={hud} /> : null}
      </Rail>
      {!done ? (
        <Animated.View key={`${lesson}${missed}${hud?.phase}`} entering={calm ? undefined : FadeInUp.duration(200)} pointerEvents="none" style={[s.tip, { top: rail.top + 12 }]} accessibilityLiveRegion="polite">
          <Card style={{ maxWidth: Math.min(340, width - 32) }} inner={{ paddingVertical: 8, alignItems: 'center' }}>
            <Text maxFontSizeMultiplier={1.2} style={[text.title, { fontSize: 21, lineHeight: 30, textAlign: 'center' }]}>{missed ? 'Here it comes again' : tip.title}</Text>
            <Text maxFontSizeMultiplier={1.2} style={[text.body, { textAlign: 'center', fontSize: 15, lineHeight: 20 }]}>{tip.body}</Text>
          </Card>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(200)} style={s.overlay}>
          <Card style={{ width: '100%', maxWidth: 400 }} inner={{ gap: 11 }}>
            <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>You&apos;re hired!</Text>
            <View style={{ alignItems: 'center' }}><Dish layers={['toast', 'butter', 'egg']} size={110} snug skin={progress.skin} /></View>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Giggle on size={34} /><Text style={[text.body, { flex: 1 }]}>If a mistake goes out, the diner giggles. Three giggles and the shift is over.</Text></View>
            <Text style={text.body}>Serve before the bar on the ticket runs out, or the plate goes as it is.</Text>
            <Toggle label="Easy mode" detail="Slower, no bell, and you always finish" value={settings.easy} onChange={(v) => setSettings({ ...settings, easy: v })} />
            <Button kind="primary" big label="Start cooking" onPress={go} />
          </Card>
        </Animated.View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, width: '100%', maxWidth: 760, alignSelf: 'center', minHeight: 50 },
  step: { flex: 1, height: 13, borderRadius: 7, borderWidth: 2.5, borderColor: C.ink },
  tip: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#3A1A22A8', alignItems: 'center', justifyContent: 'center', padding: 20 },
});
