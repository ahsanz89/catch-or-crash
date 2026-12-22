import React from 'react';
import { Text, View } from 'react-native';
import { MISSIONS, activeMissions } from '../engine/meta';
import { useApp } from '../state/AppState';
import { CherryArt } from '../ui/Art';
import { Bar, Card, Icon } from '../ui/kit';
import { Page } from '../ui/Page';
import { C, text } from '../ui/theme';

export default function Missions() {
  const { progress } = useApp();
  const active = activeMissions(progress);
  const done = MISSIONS.filter((m) => (progress.missions[m.id] ?? 0) >= m.target);
  return (
    <Page title="Goals" cherries={progress.coins}>
      <Text style={[text.strong, { color: C.ink }]}>Each goal counts within one shift. Cherries buy new plates.</Text>
      {active.map((m) => (
        <Card key={m.id} inner={{ gap: 9 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={[text.strong, { flex: 1, fontSize: 17 }]}>{m.label}</Text><Text style={text.strong}>+{m.reward}</Text><CherryArt size={24} />
          </View>
          <Bar value={progress.missions[m.id] ?? 0} target={m.target} />
          <Text style={[text.body, { fontSize: 14, lineHeight: 18 }]}>Best so far: {(progress.missions[m.id] ?? 0).toLocaleString()} of {m.target.toLocaleString()}</Text>
        </Card>
      ))}
      {active.length === 0 ? <Card><Text style={text.body}>Every goal is done. The cookbook still has silly plates to find.</Text></Card> : null}
      {done.length > 0 ? (
        <Card inner={{ gap: 8 }}>
          <Text style={text.strong}>Done</Text>
          {done.map((m) => <View key={m.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="check" size={18} color={C.good} /><Text style={text.body}>{m.label}</Text></View>)}
        </Card>
      ) : null}
    </Page>
  );
}
