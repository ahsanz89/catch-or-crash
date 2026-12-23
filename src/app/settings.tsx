import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import { openPrivacyPolicy } from '../privacy';
import { useApp } from '../state/AppState';
import { Button, Card, Toggle } from '../ui/kit';
import { Page } from '../ui/Page';
import { text } from '../ui/theme';

export default function Settings() {
  const { settings, setSettings } = useApp();
  const router = useRouter();
  const set = (k: keyof typeof settings) => (v: boolean) => setSettings({ ...settings, [k]: v });
  return (
    <Page title="Settings">
      <Card>
        <Toggle label="Easy mode" detail="Six orders and you always finish. Slower food, no bell, one odd thing at a time, and the next item glows. Dishes earn up to 2 stars." value={settings.easy} onChange={set('easy')} />
        <Toggle label="Sound" detail="Clinks, boings and the counter bell" value={settings.sound} onChange={set('sound')} />
        <Toggle label="Music" detail="The jukebox" value={settings.music} onChange={set('music')} />
        <Toggle label="Vibration" detail="Small buzz on taps and catches" value={settings.haptics} onChange={set('haptics')} />
        <Toggle label="Fewer effects" detail="No sparkles, spinning or pop-in cards" value={settings.reduceEffects} onChange={set('reduceEffects')} />
      </Card>
      <Button kind="plain" label="Practise with Gus again" onPress={() => router.push('/tutorial')} />
      <Button kind="plain" label="Privacy policy" onPress={openPrivacyPolicy} />
      <Card><Text style={text.body}>{Constants.expoConfig?.name} {Constants.expoConfig?.version}. Plays offline. No ads, no account, and nothing is sent to us.</Text></Card>
    </Page>
  );
}
