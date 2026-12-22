import { useIsFocused, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DISHES } from '../engine/menu';
import { activeMissions, cookedCount } from '../engine/meta';
import { GameView } from '../game/GameView';
import { useApp } from '../state/AppState';
import { Awning, Checks } from '../ui/Checks';
import { Button, IconButton } from '../ui/kit';
import { Purse } from '../ui/Page';
import { C, F } from '../ui/theme';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { progress, settings, calm } = useApp();
  const focused = useIsFocused();
  const k = Math.max(0.78, Math.min(1.7, width / 390, height / 780));
  const top = insets.top + 62 + 150 * k;
  const front = insets.bottom + 206;
  const done = cookedCount(progress);
  const mission = activeMissions(progress)[0];
  return (
    <View style={{ flex: 1, backgroundColor: C.mint }}>
      {focused ? <GameView mode="demo" skin={progress.skin} calm={calm} top={top} front={front} /> : null}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
        <View style={{ height: top - 34, backgroundColor: C.teal, borderBottomWidth: 3, borderColor: C.ink }} />
        <View style={{ marginTop: -3 }}><Awning width={width} height={34} /></View>
        <View style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 10, alignItems: 'center' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: 620, paddingHorizontal: 14 }}>
            <Purse n={progress.coins} />
            {progress.best > 0 ? <Text style={s.best}>Best {progress.best.toLocaleString()}{settings.easy ? ' · Easy' : ''}</Text> : null}
            <IconButton icon="gear" label="Settings" onPress={() => router.push('/settings')} />
          </View>
          <View accessible accessibilityRole="header" accessibilityLabel="Blue Plate Drop" style={[s.sign, { width: 300 * k, borderRadius: 70 * k, transform: [{ rotate: '-3deg' }] }]}>
            <View style={[s.signIn, { borderRadius: 62 * k, paddingVertical: 4 * k }]}>
              <Text allowFontScaling={false} style={[s.name, { fontSize: 45 * k, lineHeight: 60 * k }]}>Blue Plate</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * k, marginTop: -8 * k }}>
                <View style={{ width: 42 * k, height: 12 * k, overflow: 'hidden' }}><Checks width={42 * k} height={12 * k} size={6 * k} b={C.teal} /></View>
                <Text allowFontScaling={false} style={[s.name, { fontSize: 34 * k, lineHeight: 48 * k, color: C.teal }]}>Drop</Text>
                <View style={{ width: 42 * k, height: 12 * k, overflow: 'hidden' }}><Checks width={42 * k} height={12 * k} size={6 * k} b={C.teal} /></View>
              </View>
            </View>
          </View>
        </View>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 14, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 460, paddingHorizontal: 16, gap: 10 }}>
          <Button kind="primary" big label="Open the diner" onPress={() => router.push(progress.tutorialDone ? '/play' : '/tutorial')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button small kind="plain" style={{ flex: 1 }} label="Cookbook" detail={`${done} of ${DISHES.length}`} onPress={() => router.push('/cookbook')} />
            <Button small kind="plain" style={{ flex: 1 }} label="Goals" detail={mission ? `${Math.min(3, activeMissions(progress).length)} open` : 'All done'} onPress={() => router.push('/missions')} />
            <Button small kind="plain" style={{ flex: 1 }} label="Plates" detail={`${progress.unlocked.length} owned`} onPress={() => router.push('/plates')} />
          </View>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  best: { fontFamily: F.bold, fontSize: 16, color: C.paper },
  sign: { marginTop: 6, backgroundColor: C.paper, borderWidth: 4, borderColor: C.ink, padding: 5 },
  signIn: { borderWidth: 3, borderColor: C.cherry, alignItems: 'center' },
  name: { fontFamily: F.display, color: C.cherry, paddingRight: 6 },
});
