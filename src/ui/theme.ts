import { Platform, TextStyle, ViewStyle } from 'react-native';

/* House system, after the original: neutral paper and ink, one leaf green for the one filled button in a view,
   a sage ground for the map, the size drawing and the year. Colours on the page belong to the content. */
export const T = {
  paper: '#F5F5F7', card: '#FFFFFF', ink: '#1D1D1F', ink2: '#6E6E73', hair: '#E3E3E8', hair2: '#D2D2D7',
  fill: 'rgba(118,118,128,0.12)', green: '#2F6F4E', red: '#B3382C', goSoft: 'rgba(47,111,78,0.12)', redSoft: 'rgba(179,56,44,0.10)',
  sage: '#E4EAE3', sage2: '#566058', sageHair: 'rgba(29,29,31,0.14)', frost: '#56788F', heat: '#C9772E', humid: '#2E8C8C',
  grow: '#3E7B5A', punnets: '#FFFFFF', shade: 'rgba(39,50,44,0.15)', earth: 'rgba(84,66,44,0.30)',
};

export const SANS = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});
export const SERIF = Platform.select({ web: 'Georgia, "Times New Roman", serif', default: undefined });

export const text = {
  h1: { fontFamily: SERIF, fontSize: 40, fontStyle: 'italic', color: T.green, letterSpacing: -0.5 } as TextStyle,
  h2: { fontFamily: SANS, fontSize: 20, fontWeight: '600', color: T.ink, letterSpacing: -0.2 } as TextStyle,
  body: { fontFamily: SANS, fontSize: 15, lineHeight: 21, color: T.ink } as TextStyle,
  small: { fontFamily: SANS, fontSize: 13, lineHeight: 18, color: T.ink2 } as TextStyle,
  muted: { fontFamily: SANS, fontSize: 15, lineHeight: 21, color: T.ink2 } as TextStyle,
  big: { fontFamily: SANS, fontSize: 34, fontWeight: '600', color: T.ink, letterSpacing: -0.6 } as TextStyle,
};

export const card: ViewStyle = { backgroundColor: T.card, borderRadius: 24, padding: 20 };
export const ground: ViewStyle = { backgroundColor: T.sage, borderRadius: 28, padding: 18 };
export const pill: ViewStyle = { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 };
export const go: ViewStyle = { ...pill, backgroundColor: T.green };
export const quiet: ViewStyle = { ...pill, backgroundColor: T.fill };
export const round: ViewStyle = { width: 44, height: 44, borderRadius: 999, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' };
export const goText: TextStyle = { fontFamily: SANS, fontSize: 15, fontWeight: '600', color: '#FFFFFF' };
export const quietText: TextStyle = { fontFamily: SANS, fontSize: 15, fontWeight: '600', color: T.ink };
