import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CherryArt } from './Art';
import { Checks } from './Checks';
import { IconButton } from './kit';
import { C, F, text } from './theme';

/** Shared frame for menu pages: a checkerboard strip, a title and a scrolling column. */
export function Page({ title, cherries, children }: { title: string; cherries?: number; children: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: C.mint }}>
      <View style={{ backgroundColor: C.teal, paddingTop: insets.top + 10, borderColor: C.ink, borderBottomWidth: 3 }}>
        <View style={s.head}>
          <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} style={[text.title, { color: C.paper, flex: 1 }]}>{title}</Text>
          {cherries !== undefined ? <Purse n={cherries} /> : null}
        </View>
        <Checks width={width} height={20} size={10} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 28, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' }}>{children}</ScrollView>
    </View>
  );
}
export const Purse = ({ n }: { n: number }) => (
  <View style={s.purse} accessible accessibilityLabel={`${n} cherries`}><CherryArt size={24} /><Text allowFontScaling={false} style={{ fontFamily: F.bold, fontSize: 17, color: C.ink }}>{n}</Text></View>
);
const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingBottom: 10, width: '100%', maxWidth: 672, alignSelf: 'center' },
  purse: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 11, borderRadius: 20, borderWidth: 3, borderColor: C.ink, backgroundColor: C.paper },
});
