import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { G, Line, Text as SvgText } from 'react-native-svg';
import { ArrowRight, MapPin } from 'phosphor-react-native';
import type { Climate } from '../domain/types';
import { ZONES, zoneOf } from '../domain/windows';
import { MapPoint, mapPoints } from '../data/climate';
import { AusMap } from './AusMap';
import { F, SANS, T, card, go, goText, ground, text } from './theme';
import { Account } from './Account';
import { Logo } from './icons';
import { Loading } from './Loading';

export function Setup(props: {
  climate: Climate | null; pickPostcode: (pc: string) => void; loading: boolean;
  /** What's drawn so far, e.g. "1 raised bed and 3 pots". */
  gardenSummary: string; onMap: () => void; onContinue: () => void;
}) {
  const { climate, pickPostcode, loading, gardenSummary, onMap, onContinue } = props;
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [pc, setPc] = useState(climate?.postcode || '');
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [sources, setSources] = useState(false);
  useEffect(() => { mapPoints().then(setPoints); }, []);
  // When the postcode's climate arrives (or changes), show its postcode in the field.
  const [shownFor, setShownFor] = useState(climate?.postcode);
  if (climate?.postcode && climate.postcode !== shownFor) { setShownFor(climate.postcode); setPc(climate.postcode); }
  const colW = wide ? Math.min(600, (width - 80) / 2) : Math.min(600, width - 24);
  const zone = climate ? ZONES[zoneOf(climate)] : null;
  const frost = climate ? (climate.lastFrost != null ? `Last frost ${new Date(2025, 0, climate.lastFrost).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}` : 'Frost is rare') : '';

  const typePc = (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 4);
    setPc(clean);
    if (clean.length === 4) pickPostcode(clean);
  };

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12, paddingBottom: 120, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 1240, flexDirection: 'row', justifyContent: 'flex-end' }}><Account /></View>
        <View style={{ alignItems: 'center', marginTop: 4, marginBottom: 22 }}>
          <Logo size={96} />
          <Text style={text.title}>PlantKeeper</Text>
          <Text style={[text.muted, { marginTop: 2 }]}>Plan a vegetable, herb and flower garden for where you live.</Text>
        </View>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'stretch' }}>
          <View style={[ground, { width: colW, padding: 26 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <Step n={1} title="Where is your garden?" />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: T.glass75, borderRadius: 999, paddingHorizontal: 16, height: 48 }}>
                <MapPin size={18} color={T.ink2} weight={pc.length === 4 ? 'fill' : 'regular'} />
                <Text style={text.label}>Postcode</Text>
                <TextInput value={pc} onChangeText={typePc} inputMode="numeric" maxLength={4} placeholder="3000" placeholderTextColor={T.placeholder} accessibilityLabel="Postcode"
                  style={{ width: 58, fontFamily: F.semi, fontSize: 18, color: T.ink, outlineStyle: 'none' } as any} />
              </View>
            </View>
            <View style={{ backgroundColor: T.glass45, borderRadius: 20, marginTop: 18, padding: 10, alignItems: 'center' }}>
              <AusMap points={points} chosen={climate} onPick={code => { setPc(code); pickPostcode(code); }} width={colW - 72} />
            </View>
            <View style={{ marginTop: 14, minHeight: 48 }}>
              {loading ? <Loading inline label={`Looking up ${pc}…`} /> : climate && zone ? (
                <>
                  <Text style={[text.strong, { fontSize: 17 }]}>{zone.name} · {frost}</Text>
                  <Text style={text.muted}>{climate.demo ? `Using ${climate.place} averages: no local data for ${climate.postcode}.` : `${zone.blurb}.`}</Text>
                </>
              ) : (
                <Text style={text.muted}>Type a postcode, or tap the map.</Text>
              )}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 }}>
              {Object.values(ZONES).map(z => (
                <View key={z.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: z.colour }} />
                  <Text style={text.small}>{z.name}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[ground, { width: colW, padding: 26, gap: 14 }]}>
            <Step n={2} title="Draw your garden" />
            <Text style={text.muted}>Beds, pots, window boxes and trees, at their real sizes, where they are in your yard.</Text>
            <View style={[card, { padding: 22, gap: 12 }]}>
              <Text style={text.body}>{gardenSummary}</Text>
              <Pressable onPress={onMap} accessibilityRole="button" style={[go, { alignSelf: 'flex-start' }]}>
                <Text style={goText}>Open the garden map</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* The bar along the foot, as in the original: sources on the left, the one filled button on the right. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: T.paperGlass, borderTopWidth: 1, borderColor: T.hair, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => setSources(!sources)}><Text style={text.label}>Sources</Text></Pressable>
        <Pressable onPress={onContinue} disabled={!climate} accessibilityRole="button" style={[go, { height: 56, paddingHorizontal: 30, opacity: climate ? 1 : 0.4 }]}>
          <Text style={[goText, { fontSize: 17 }]}>Choose your plants</Text>
          <ArrowRight size={18} color={T.white} />
        </Pressable>
      </View>
      {sources && (
        <Pressable onPress={() => setSources(false)} style={{ position: 'absolute', left: 16, bottom: 90, maxWidth: 520, backgroundColor: T.white, borderRadius: 18, padding: 18, gap: 8, shadowColor: T.shadow, shadowOpacity: 0.12, shadowRadius: 20 }}>
          <Text style={text.small}>Climate: SILO gridded daily data 1995–2024 (Queensland Government, CC BY 4.0), at a point inside each ABS Postal Area 2021 (CC BY 4.0). Islands outside SILO use Bureau of Meteorology station averages.</Text>
          <Text style={text.small}>Map outline: Natural Earth (public domain). Daylight: SunCalc. Icons: Phosphor (MIT). Type: Newsreader and Inter (OFL).</Text>
          <Text style={[text.small, { color: T.green, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={() => Linking.openURL('https://www.longpaddock.qld.gov.au/silo/')}>About SILO</Text>
        </Pressable>
      )}
    </View>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: T.white, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.semi, fontSize: 16, color: T.ink }}>{n}</Text>
      </View>
      <Text style={[text.serif, { fontSize: 28 }]}>{title}</Text>
    </View>
  );
}

/* Plain plan-view marks for the four kinds of garden. */
export function Dim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <G>
      <Line x1={x1} y1={y} x2={x2} y2={y} stroke={T.ink2} strokeWidth={1} />
      <Line x1={x1} y1={y - 4} x2={x1} y2={y + 4} stroke={T.ink2} strokeWidth={1} />
      <Line x1={x2} y1={y - 4} x2={x2} y2={y + 4} stroke={T.ink2} strokeWidth={1} />
      <SvgText x={(x1 + x2) / 2} y={y - 7} textAnchor="middle" fontSize={14} fill={T.ink2} fontFamily={SANS}>{label}</SvgText>
    </G>
  );
}
