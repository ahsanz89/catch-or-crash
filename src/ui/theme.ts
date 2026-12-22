import { StyleSheet } from 'react-native';
/** Diner enamel: cream, cherry and teal, outlined in dark cocoa like an old menu sign. */
export const C = {
  ink: '#3A1A22', inkSoft: '#6E4A4C', paper: '#FFF6E3', paperDim: '#F6E3C2', line: '#E3C89B', off: '#B9A48F',
  cherry: '#C81E3A', cherryDark: '#8F1228', teal: '#0E7472', tealDark: '#0A5453', mint: '#A5DDD4', butter: '#F6C445',
  chrome: '#D3DEE1', chromeDark: '#8FA1A8', good: '#1F7A4D', white: '#FFFFFF',
};
export const F = { display: 'Shrikhand_400Regular', body: 'Figtree_600SemiBold', bold: 'Figtree_800ExtraBold' };
/** Enamel signs: a cocoa rim, a cream line, then the colour. */
export const SHAPE = { button: 15, card: 22, icon: 24, rim: 3, line: 2.5 };
export const text = StyleSheet.create({
  // Shrikhand leans, so it needs a little room on the right or the last letter is cut.
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 38, color: C.cherry, paddingRight: 6 },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft },
  strong: { fontFamily: F.bold, fontSize: 16, color: C.ink },
});
