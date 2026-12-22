import { Figtree_600SemiBold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStateProvider } from '../state/AppState';
import { C } from '../ui/theme';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [fonts, fontError] = useFonts({ Shrikhand_400Regular, Figtree_600SemiBold, Figtree_800ExtraBold });
  const [loaded, setLoaded] = useState(false);
  const onReady = useCallback(() => setLoaded(true), []);
  const show = (fonts || !!fontError) && loaded;
  useEffect(() => { if (show) SplashScreen.hide(); }, [show]);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" hidden />
      <AppStateProvider onReady={onReady}>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: C.mint } }} />
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
