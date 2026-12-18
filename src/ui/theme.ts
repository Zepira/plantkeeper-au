import type { TextStyle, ViewStyle } from 'react-native';

/* House system, after the Garden Planner: neutral paper, white cards, ink text, one leaf-green filled button per view,
   a serif for big headings (Newsreader) and a plain sans for everything else (Inter). The colours on the page belong
   to the content: the zones, the plants and the year. Fonts are loaded in App.tsx. */
export const T = {
  paper: '#F2F2F0', card: '#FFFFFF', ink: '#1D1D1F', ink2: '#6E6E73', hair: '#E6E6E3', hair2: '#D5D5D1',
  fill: 'rgba(118,118,128,0.10)', tile: '#F2F2F0', green: '#2F6F4E', red: '#B3382C', goSoft: 'rgba(47,111,78,0.12)', redSoft: 'rgba(179,56,44,0.10)',
  sage: '#E4EAE3', sage2: '#566058', sageHair: 'rgba(29,29,31,0.10)', frost: '#56788F', heat: '#C9772E', humid: '#2E8C8C',
  grow: '#3E7B5A', punnets: '#DCE5DC', shade: 'rgba(39,50,44,0.15)',
  white: '#FFFFFF', shadow: '#000000', placeholder: '#A1A1A6', rowActive: '#F6F7F4', choiceActive: '#F3F7F3', pin: '#161617',
  pinShadow: 'rgba(22,22,23,0.25)', plantFallback: '#B8923A', pick: '#C2452D', line20: 'rgba(29,29,31,0.2)',
  scrim: 'rgba(29,29,31,0.35)', paperGlass: 'rgba(242,242,240,0.94)',
  // The garden map (M1): soil, pots, canopy and the things around the garden.
  soil: '#B98B5E', soilEdge: '#7E5A38', terracotta: '#C97B4A', canopy: '#8FB37F', canopyEdge: '#4F7A45',
  // Soil marks (texture.ts) and what pots and beds are made of (rims and edges on the map).
  soilDark: '#7A5634', soilLight: '#D9B68C',
  // Your property: lawn under everything.
  grass: '#BCD49A', grassEdge: '#8AAE66',
  plastic: '#3B3E3C', glazed: '#3E6F8E', concrete: '#A9A7A0', fabric: '#55534D', steel: '#9EA7AB', brick: '#9A5B45',
  houseFill: '#CFCFCB', pathFill: '#E8E0CF', timber: '#8B7355', mapGrid: 'rgba(29,29,31,0.07)', mapGridStrong: 'rgba(29,29,31,0.14)',
  // Feed my family (M6): harvest that feeds you, and harvest beyond what you eat. Checked with the dataviz validator.
  chartFed: '#23804F', chartSpare: '#86C06B',
  // The pantry chart (PANTRY-MODEL step 5): eaten from the store, and from the freezer or jars. Validated with the
  // dataviz validator alongside chartFed and chartSpare (light surface; gold and spare are relieved by the legend and table).
  chartStore: '#D9A021', chartPreserved: '#9C3D57',
  // Plant your beds: how well a bed suits the crop picked up (good uses green and goSoft).
  amber: '#9A5B0C', amberSoft: 'rgba(154,91,12,0.16)', noSoft: 'rgba(29,29,31,0.18)',
  // The picture view (U5): flowers on a plant, and shadows on the ground.
  bloom: '#F2CF5B', picShadow: 'rgba(39,50,44,0.28)',
  // The sun map: hours of direct sun, most to least (one warm hue fading to grey).
  sun8: '#E8A23A', sun6: '#F0C46A', sun4: '#F4DCA4', sun2: '#C9CCC4', sun0: '#8E958C',
  glass75: 'rgba(255,255,255,0.75)', glass60: 'rgba(255,255,255,0.6)', glass45: 'rgba(255,255,255,0.45)',
};

export const F = {
  sans: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold',
  serif: 'Newsreader_400Regular', serifItalic: 'Newsreader_400Regular_Italic',
};
/** For SVG text, which takes a CSS family list. */
export const SANS = 'Inter_400Regular, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SANS_SEMI = 'Inter_600SemiBold, -apple-system, "Segoe UI", Roboto, sans-serif';

export const text = {
  title: { fontFamily: F.serifItalic, fontSize: 52, lineHeight: 60, color: T.green, letterSpacing: -0.5 } as TextStyle,
  serif: { fontFamily: F.serif, fontSize: 30, lineHeight: 36, color: T.ink, letterSpacing: -0.3 } as TextStyle,
  date: { fontFamily: F.serif, fontSize: 44, lineHeight: 52, color: T.ink, letterSpacing: -0.5 } as TextStyle,
  h2: { fontFamily: F.semi, fontSize: 20, lineHeight: 26, color: T.ink, letterSpacing: -0.2 } as TextStyle,
  body: { fontFamily: F.sans, fontSize: 15, lineHeight: 22, color: T.ink } as TextStyle,
  strong: { fontFamily: F.semi, fontSize: 15, lineHeight: 22, color: T.ink } as TextStyle,
  row: { fontFamily: F.medium, fontSize: 17, lineHeight: 22, color: T.ink } as TextStyle,
  small: { fontFamily: F.sans, fontSize: 13, lineHeight: 18, color: T.ink2 } as TextStyle,
  muted: { fontFamily: F.sans, fontSize: 15, lineHeight: 21, color: T.ink2 } as TextStyle,
  label: { fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.ink2 } as TextStyle,
};

export const card: ViewStyle = { backgroundColor: T.card, borderRadius: 28, padding: 28 };
export const ground: ViewStyle = { backgroundColor: T.sage, borderRadius: 28, padding: 22 };
export const pill: ViewStyle = { minHeight: 48, paddingHorizontal: 22, borderRadius: 999, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 };
export const go: ViewStyle = { ...pill, backgroundColor: T.green };
export const quiet: ViewStyle = { ...pill, backgroundColor: T.fill };
export const round: ViewStyle = { width: 44, height: 44, borderRadius: 999, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' };
export const goText: TextStyle = { fontFamily: F.semi, fontSize: 16, lineHeight: 20, color: T.white };
export const quietText: TextStyle = { fontFamily: F.semi, fontSize: 16, lineHeight: 20, color: T.ink };
export const chip: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 34, borderRadius: 999, backgroundColor: T.tile };
export const tileIcon: ViewStyle = { width: 56, height: 56, borderRadius: 16, backgroundColor: T.tile, alignItems: 'center', justifyContent: 'center' };
