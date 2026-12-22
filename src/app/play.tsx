import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATCH_RATES } from '../audio/sounds';
import { WORLD } from '../engine/config';
import { DISHES, TWISTS, twistName } from '../engine/menu';
import { activeMissions, missingDishes, settleRun, type RunResult, type Settled } from '../engine/meta';
import type { GameEvent, Served } from '../engine/types';
import { GameView, type GameHandle, type Hud } from '../game/GameView';
import { useApp } from '../state/AppState';
import { CherryArt, Dish, Giggle, Regular, Stars } from '../ui/Art';
import { Bar, Button, Card, IconButton } from '../ui/kit';
import { Rail, Ticket, useRail } from '../ui/Ticket';
import { C, F, text } from '../ui/theme';

interface Outcome extends Settled { run: RunResult; closed: boolean }
const EMPTY: Hud = {
  phase: 'ready', stage: 'cook', dish: 0, step: 0, layers: [], score: 0, mult: 1, giggles: 0, lid: false, served: [], perfects: 0, streak: 0, tosses: 0,
  neats: 0, cherries: 0, lesson: 0, x: 180, slots: [],
};
const OOPS: Record<string, string> = { duck: 'Quack!', sock: 'A sock?!', clock: 'Tick-tock!', teddy: 'Hello, teddy!', hat: 'Party time!', cactus: 'Prickly!' };

export default function Play() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const rail = useRail();
  const router = useRouter();
  const { progress, settings, getProgress, setProgress, calm, play, buzz } = useApp();
  const game = useRef<GameHandle>(null);
  const bell = useSharedValue(1);
  const [wanted, setWanted] = useState(() => missingDishes(progress));
  const [hud, setHud] = useState<Hud | null>(null);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [plate, setPlate] = useState<Served | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [count, setCount] = useState(0);
  const last = useRef<Hud>(EMPTY);
  const noteId = useRef(0);
  const say = useCallback((t: string) => setNote({ id: ++noteId.current, text: t }), []);

  const finish = useCallback((h: Hud, closed: boolean) => {
    const run: RunResult = {
      score: h.score, cherries: h.cherries, dishes: h.served.length, perfects: h.perfects, streak: h.streak, tosses: h.tosses, neats: h.neats,
      silly: h.served.filter((d) => d.twist).length, served: h.served,
    };
    const result = settleRun(getProgress(), run);
    setProgress(result.progress); // saved before the results appear, so closing the app loses nothing
    setPlate(null);
    setOutcome({ ...result, run, closed });
    if (result.newBest || result.completed.length || result.newDishes.length) { play('best'); buzz('success'); }
  }, [getProgress, setProgress, play, buzz]);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    last.current = h;
    setHud(h);
    for (const e of events) {
      if (e === 'catch') { play('catch', CATCH_RATES[Math.min(5, h.layers.filter((l) => l.right).length - 1)]); buzz('light'); }
      else if (e === 'cherry') { play('catch', CATCH_RATES[(h.cherries * 2) % 6]); buzz('light'); }
      else if (e === 'wrong') { play('silly'); buzz('heavy'); say(`${OOPS[h.layers[h.layers.length - 1]?.kind] ?? 'Not yet!'} Tap to toss it`); }
      else if (e === 'toss') { play('toss'); buzz('light'); say('Good save!'); }
      else if (e === 'flip') play('toss');
      else if (e === 'miss') say('Here it comes again');
      else if (e === 'lid') { play('sparkle'); buzz('success'); say('Lid! It blocks one mistake'); }
      else if (e === 'bounce') { play('toss'); buzz('light'); say('Bonk! Saved by the lid'); }
      else if (e === 'settle') say('One giggle settled');
      else if (e === 'bell') play('bell');
      else if (e === 'serve') {
        const d = h.served[h.served.length - 1];
        setPlate(d);
        setNote(null);
        play(d.twist ? 'giggle' : 'bell');
        buzz(d.twist ? 'heavy' : 'success');
      } else if (e === 'order' || e === 'wave') { setPlate(null); if (e === 'wave') play('sparkle'); }
      else if (e === 'over') finish(h, false);
      else if (e === 'done') finish(h, true);
    }
  }, [play, buzz, say, finish]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 1200);
    return () => clearTimeout(t);
  }, [note]);
  // "3, 2, 1" before play continues, so nobody resumes straight into a sock.
  useEffect(() => {
    if (count === 0) return;
    const t = setTimeout(() => {
      if (count === 1) game.current?.resume();
      setCount(count - 1);
    }, 600);
    return () => clearTimeout(t);
  }, [count]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') return;
      setCount(0);
      game.current?.pause();
    });
    return () => sub.remove();
  }, []);
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (last.current.phase !== 'playing') return false; // default: leave
      game.current?.pause();
      return true;
    });
    return () => sub.remove();
  }, []));

  const again = useRef(false);
  const restart = () => {
    setWanted(missingDishes(getProgress()));
    again.current = true;
    setOutcome(null); setPlate(null); setCount(0); setNote(null);
  };
  // After the wanted list has reached GameView.
  useEffect(() => { if (again.current) { again.current = false; game.current?.restart(); } }, [wanted]);
  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const h = hud ?? EMPTY;
  const ready = h.phase === 'ready';

  return (
    <View style={{ flex: 1 }}>
      <GameView ref={game} mode="shift" easy={settings.easy} wanted={wanted} skin={progress.skin} calm={calm} top={rail.top} front={56 + insets.bottom} bell={bell} onEvents={onEvents} />
      <Rail>
        <View pointerEvents="box-none" style={[s.bar, { paddingTop: insets.top + 8 }]}>
          <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Text allowFontScaling={false} style={s.score} accessibilityLabel={`Score ${h.score}`}>{h.score.toLocaleString()}</Text>
            {h.mult > 1 ? <Animated.Text key={h.mult} entering={ZoomIn.duration(140)} allowFontScaling={false} style={s.mult}>×{h.mult}</Animated.Text> : null}
          </View>
          {settings.easy ? <Text allowFontScaling={false} style={s.easy}>{Math.min(6, h.served.length + 1)} of 6</Text> : (
            <View pointerEvents="none" style={{ flexDirection: 'row', gap: 4, marginRight: 12 }} accessible accessibilityLabel={`${h.giggles} of 3 giggles`}>
              {[0, 1, 2].map((i) => <Giggle key={i} on={i < h.giggles} size={30} />)}
            </View>
          )}
          <View style={{ width: 48 }}>{h.phase === 'playing' ? <IconButton icon="pause" label="Pause" onPress={() => game.current?.pause()} /> : null}</View>
        </View>
        {hud ? <Ticket hud={hud} bell={settings.easy ? undefined : bell} /> : null}
      </Rail>

      {note && !outcome && !plate ? (
        <View pointerEvents="none" style={[s.center, { top: rail.top + 10 }]}>
          <Animated.Text key={note.id} entering={calm ? undefined : ZoomIn.duration(130)} exiting={FadeOut.duration(140)} allowFontScaling={false} style={s.note}>{note.text}</Animated.Text>
        </View>
      ) : null}
      {plate && !outcome ? <PlateUp plate={plate} n={h.served.length - 1} top={rail.top + 14} calm={calm} /> : null}

      {ready ? (
        <View pointerEvents="none" style={[s.center, { top: rail.top + 26 }]}>
          <Card style={{ maxWidth: Math.min(330, width - 50) }} inner={{ alignItems: 'center', paddingVertical: 10 }}>
            <Text maxFontSizeMultiplier={1.2} style={text.title}>Slide to start</Text>
            <Text maxFontSizeMultiplier={1.2} style={[text.body, { textAlign: 'center' }]}>Catch what the ticket says, left to right. Tap to toss off a mistake.</Text>
          </Card>
        </View>
      ) : null}
      {count > 0 ? <View pointerEvents="none" style={[s.overlay, { backgroundColor: 'transparent' }]}><Animated.Text key={count} entering={ZoomIn.duration(180)} style={s.count}>{count}</Animated.Text></View> : null}

      {h.phase === 'paused' && count === 0 ? (
        <Animated.View entering={FadeIn.duration(120)} style={s.overlay}>
          <Card style={s.sheet} inner={{ gap: 10 }}>
            <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>Coffee break</Text>
            <Button kind="primary" big label="Resume" onPress={() => setCount(3)} />
            <Button kind="soft" label="Start over" onPress={restart} />
            <Button kind="soft" label="Home" onPress={home} />
          </Card>
        </Animated.View>
      ) : null}
      {outcome ? (
        <Animated.View entering={FadeIn.duration(160)} style={[s.overlay, { paddingVertical: insets.top + 12 }]}>
          <Animated.View entering={calm ? undefined : FadeInDown.duration(260)} style={{ width: '100%', maxWidth: 420, flexShrink: 1 }}>
            <Card style={{ flexShrink: 1 }} inner={{ gap: 10, flexShrink: 1 }}>
              <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 9 }} showsVerticalScrollIndicator={false}><Results outcome={outcome} /></ScrollView>
              <Button kind="primary" big label="Play again" onPress={restart} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button small kind="soft" style={{ flex: 1 }} label="Cookbook" onPress={() => router.replace('/cookbook')} />
                <Button small kind="soft" style={{ flex: 1 }} label="Home" onPress={home} />
              </View>
            </Card>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** The moment a plate goes out: its name, and how the customer takes it. */
function PlateUp({ plate, n, top, calm }: { plate: Served; n: number; top: number; calm: boolean }) {
  const silly = plate.twist;
  return (
    <View pointerEvents="none" style={[s.center, { top }]}>
      <Animated.View entering={calm ? FadeIn.duration(120) : ZoomIn.duration(180)} exiting={FadeOut.duration(140)} style={{ alignItems: 'center' }} accessible accessibilityLiveRegion="polite"
        accessibilityLabel={silly ? `${twistName(plate.dish, silly)}. The diner giggles.` : `${DISHES[plate.dish].name} served, ${plate.stars} stars`}>
        <View style={{ marginBottom: -14, zIndex: 1 }}><Regular index={n} size={74} laughing={!!silly || plate.stars === 3} /></View>
        <Card inner={{ alignItems: 'center', paddingVertical: 10, paddingHorizontal: 18 }}>
          <Text maxFontSizeMultiplier={1.1} style={[text.title, { fontSize: 23, lineHeight: 32, textAlign: 'center' }]}>{silly ? twistName(plate.dish, silly) : DISHES[plate.dish].name}</Text>
          {silly ? <Text style={text.strong}>{silly === 'half' ? 'Ding! Out it goes. Hee hee!' : 'Ha ha! That was not on the menu'}</Text> : <><Stars earned={plate.stars} size={30} /><Text style={text.strong}>{['', 'Order up!', 'Perfect plate!', 'Perfect and quick!'][plate.stars]}</Text></>}
        </Card>
      </Animated.View>
    </View>
  );
}

function Results({ outcome }: { outcome: Outcome }) {
  const { progress } = useApp();
  const { width } = useWindowDimensions();
  const { run, closed, newBest, completed, newDishes, newSilly } = outcome;
  const reward = completed.reduce((n, m) => n + m.reward, 0);
  const next = activeMissions(progress)[0];
  const shown = run.served.slice(-4);
  const news = [
    newDishes.length ? `New in your cookbook: ${newDishes.length === 1 ? DISHES[newDishes[0]].name : `${newDishes.length} dishes`}` : '',
    newSilly ? `${newSilly} new silly plate${newSilly > 1 ? 's' : ''} collected` : '',
  ].filter(Boolean);
  return (
    <>
      <View style={{ alignItems: 'center' }}>
        <Text accessibilityRole="header" style={[text.title, { fontSize: 22, lineHeight: 30, textAlign: 'center' }]}>{closed ? (run.dishes >= WORLD.fullShift ? 'You fed the whole town!' : 'Closing time!') : 'Everyone’s in stitches!'}</Text>
        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: 50, lineHeight: 64, color: C.ink, paddingRight: 8 }}>{run.score.toLocaleString()}</Text>
        <Text style={[text.strong, { color: newBest ? C.good : C.inkSoft }]}>{newBest ? 'New best!' : `Best ${progress.best.toLocaleString()}`}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 2 }}>
        {shown.map((d, i) => (
          <View key={i} style={{ alignItems: 'center' }} accessible accessibilityLabel={d.twist ? twistName(d.dish, d.twist) : `${DISHES[d.dish].name}, ${d.stars} stars`}>
            <Dish layers={d.layers} size={Math.min(74, (width - 110) / 4)} skin={progress.skin} />
            {d.twist ? <Giggle on size={17} /> : <Stars earned={d.stars} size={14} />}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat n={run.dishes} label="plates out" /><Stat n={run.perfects} label="perfect" /><Stat n={run.cherries + reward} label="cherries" />
      </View>
      {news.length ? <View style={[s.done, { backgroundColor: C.paperDim }]}><Text style={[text.strong, { flex: 1 }]}>{news.join('. ')}</Text></View> : null}
      {(completed.length <= 1 ? completed : [{ id: 'all', label: `${completed.length} goals reached`, reward }]).map((m) => (
        <View key={m.id} style={s.done}><Text style={[text.strong, { flex: 1 }]}>{m.label}</Text><Text style={text.strong}>+{m.reward}</Text><CherryArt size={22} /></View>
      ))}
      {next ? (
        <View style={{ gap: 5 }}>
          <Text style={[text.body, { fontSize: 14, lineHeight: 19 }]}>Next goal: {next.label.toLowerCase()} ({progress.missions[next.id] ?? 0} of {next.target.toLocaleString()})</Text>
          <Bar value={progress.missions[next.id] ?? 0} target={next.target} />
        </View>
      ) : <Text style={[text.body, { fontSize: 14 }]}>{`All goals reached. Try for every silly plate: ${TWISTS.length} for each dish.`}</Text>}
    </>
  );
}
const Stat = ({ n, label }: { n: number; label: string }) => (
  <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${n} ${label}`}>
    <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 30, color: C.ink, paddingRight: 3 }}>{n}</Text>
    <Text style={[text.body, { fontSize: 13, lineHeight: 17 }]}>{label}</Text>
  </View>
);

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  score: { fontFamily: F.display, fontSize: 30, lineHeight: 44, color: C.paper, paddingRight: 5 },
  mult: { fontFamily: F.bold, fontSize: 17, color: C.ink, backgroundColor: C.butter, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 9, borderWidth: 2, borderColor: C.ink },
  easy: { fontFamily: F.bold, fontSize: 16, color: C.paper, marginRight: 12 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
  note: { fontFamily: F.bold, fontSize: 18, color: C.ink, backgroundColor: C.paper, paddingHorizontal: 15, paddingVertical: 7, borderRadius: 20, borderWidth: 3, borderColor: C.ink, overflow: 'hidden' },
  count: { fontFamily: F.display, fontSize: 96, lineHeight: 130, color: C.paper, textShadowColor: C.ink, textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 2, paddingHorizontal: 12 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#3A1A22A8', alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 360 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#CDEBD9', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
});
