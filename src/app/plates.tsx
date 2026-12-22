import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { DISHES } from '../engine/menu';
import { PLATES, choosePlate } from '../engine/meta';
import { useApp } from '../state/AppState';
import { CherryArt, Dish } from '../ui/Art';
import { Button, Card } from '../ui/kit';
import { Page } from '../ui/Page';
import { text } from '../ui/theme';

const SHOW = [3, 2, 0, 4, 1, 11];
export default function Plates() {
  const { progress, getProgress, setProgress, play, buzz } = useApp();
  const [short, setShort] = useState<number | null>(null);
  const pick = (i: number) => {
    const owned = progress.unlocked.includes(i);
    const next = choosePlate(getProgress(), i);
    if (!next) { setShort(i); buzz('heavy'); return; }
    setShort(null);
    setProgress(next);
    if (!owned) { play('best'); buzz('success'); }
  };
  return (
    <Page title="Plates" cherries={progress.coins}>
      <Text style={text.strong}>Earn cherries from perfect plates, cherry showers and goals. Plates are only for looks.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {PLATES.map((p, i) => {
          const owned = progress.unlocked.includes(i);
          const using = progress.skin === i;
          return (
            <Card key={p.id} style={{ flexBasis: '45%', flexGrow: 1 }} inner={{ alignItems: 'center', gap: 6, padding: 10 }}>
              <Dish layers={DISHES[SHOW[i]].steps} size={112} skin={i} />
              <Text style={[text.strong, { textAlign: 'center' }]}>{p.name}</Text>
              {using ? <Button kind="action" style={{ width: '100%' }} label="In use" onPress={() => {}} disabled /> : owned ? <Button kind="soft" style={{ width: '100%' }} label="Use" onPress={() => pick(i)} /> : (
                <Button kind="soft" style={{ width: '100%' }} label={`Get for ${p.cost}`} onPress={() => pick(i)}><View style={{ position: 'absolute', right: 8, top: 10 }}><CherryArt size={22} /></View></Button>
              )}
              {short === i ? <Text accessibilityLiveRegion="polite" style={[text.body, { fontSize: 14, lineHeight: 18 }]}>{p.cost - progress.coins} more cherries to go</Text> : null}
            </Card>
          );
        })}
      </View>
    </Page>
  );
}
