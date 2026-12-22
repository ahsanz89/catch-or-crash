import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DISHES, NAMES, TWISTS, TWIST_NAMES, type Kind, type Twist } from '../engine/menu';
import { MAX_SILLY, cookedCount, dishStars, sillyCount, sillyKey } from '../engine/meta';
import { useApp } from '../state/AppState';
import { Dish, Food, Stars } from '../ui/Art';
import { Card } from '../ui/kit';
import { Page } from '../ui/Page';
import { C, F, text } from '../ui/theme';

/** How a silly plate looks in the book. */
const sillyLayers = (dish: number, t: Twist): Kind[] => {
  const steps: Kind[] = [...DISHES[dish].steps];
  if (t === 'half') return steps.slice(0, Math.ceil(steps.length / 2));
  if (t === 'mixed') return steps.reverse();
  steps.splice(steps.length - 1, 0, t);
  return steps;
};

export default function Cookbook() {
  const { progress, play, tapHaptic } = useApp();
  const [open, setOpen] = useState(0);
  const [twist, setTwist] = useState<Twist | null>(null);
  const dish = DISHES[open];
  const cooked = dishStars(progress, open) > 0;
  const found = (t: Twist) => !!progress.silly[sillyKey(open, t)];
  return (
    <Page title="Cookbook">
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Text style={[text.strong, { flex: 1 }]}>{cookedCount(progress)} of {DISHES.length} dishes</Text>
        <Text style={text.strong}>{sillyCount(progress)} of {MAX_SILLY} silly plates</Text>
      </View>
      <Card inner={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Dish layers={twist ? sillyLayers(open, twist) : dish.steps} size={128} skin={progress.skin} outline={!twist && !cooked} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[text.title, { fontSize: 23, lineHeight: 30 }]}>{twist ? `${TWIST_NAMES[twist]} plate` : dish.name}</Text>
            <Stars earned={dishStars(progress, open)} size={24} />
            <Text style={[text.body, { fontSize: 14, lineHeight: 19 }]}>{cooked ? dish.steps.map((k) => NAMES[k]).join(', then ') : 'Not cooked yet. Watch for this order on your next shift.'}</Text>
          </View>
        </View>
        <Text style={text.strong}>Silly versions</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {TWISTS.map((t) => {
            const has = found(t);
            const on = twist === t;
            return (
              <Pressable key={t} accessibilityRole="button" accessibilityState={{ disabled: !has, selected: on }} accessibilityLabel={has ? `${TWIST_NAMES[t]} plate` : 'Silly plate not found yet'} disabled={!has}
                onPress={() => { tapHaptic(); play('tap'); setTwist(on ? null : t); }} style={[s.sticker, has ? { backgroundColor: C.butter, borderColor: on ? C.cherry : C.ink, borderStyle: 'solid' } : null]}>
                {has ? (t === 'mixed' || t === 'half' ? <Text style={s.word}>{TWIST_NAMES[t]}</Text> : <Food centred kind={t} size={44} />) : <Text style={s.unknown}>?</Text>}
              </Pressable>
            );
          })}
        </View>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {DISHES.map((d, i) => {
          const n = dishStars(progress, i);
          return (
            <Pressable key={d.id} accessibilityRole="button" accessibilityState={{ selected: i === open }} accessibilityLabel={`${d.name}, ${n ? `${n} of 3 stars` : 'not cooked yet'}`}
              onPress={() => { tapHaptic(); play('tap'); setOpen(i); setTwist(null); }} style={[s.tile, i === open && { borderColor: C.cherry, backgroundColor: C.white }]}>
              <Dish layers={d.steps} size={78} skin={progress.skin} outline={!n} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={[text.strong, { fontSize: 13 }]}>{d.name}</Text>
              <Stars earned={n} size={15} />
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  tile: { width: '30.5%', maxWidth: 150, minWidth: 92, flexGrow: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 16, borderWidth: 3, borderColor: C.ink, backgroundColor: C.paper },
  sticker: { width: 62, height: 56, borderRadius: 14, borderWidth: 2.5, borderStyle: 'dashed', borderColor: C.off, alignItems: 'center', justifyContent: 'center' },
  word: { fontFamily: F.bold, fontSize: 11, color: C.ink, textAlign: 'center' },
  unknown: { fontFamily: F.display, fontSize: 20, color: C.inkSoft, paddingRight: 2 },
});
