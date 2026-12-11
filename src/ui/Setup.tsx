import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { ArrowRight, MapPin, Minus, Plus } from 'phosphor-react-native';
import type { Climate, GardenKind } from '../domain/types';
import { ZONES, zoneOf } from '../domain/windows';
import { Garden, GardenInput, POTS, SILLS, SIZES, metres } from '../domain/garden';
import { MapPoint, mapPoints } from '../data/climate';
import { AusMap } from './AusMap';
import { F, SANS, T, card, go, goText, ground, text } from './theme';
import { Account } from './Account';

const KINDS: [GardenKind, string][] = [['sill', 'Window'], ['pots', 'Pots'], ['bed', 'Bed'], ['plot', 'Plot']];

export function Setup(props: {
  climate: Climate | null; pickPostcode: (pc: string) => void; loading: boolean;
  garden: Garden; setGarden: (patch: Partial<GardenInput>) => void; onContinue: () => void;
}) {
  const { climate, pickPostcode, loading, garden, setGarden, onContinue } = props;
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
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 120, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 1240, flexDirection: 'row', justifyContent: 'flex-end' }}><Account /></View>
        <View style={{ alignItems: 'center', marginTop: 4, marginBottom: 22 }}>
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
              {loading ? <Text style={text.muted}>Looking up {pc}…</Text> : climate && zone ? (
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

          <View style={[ground, { width: colW, padding: 26 }]}>
            <Step n={2} title="What are you planting in?" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              {KINDS.map(([k, name]) => {
                const on = garden.kind === k;
                return (
                  <Pressable key={k} onPress={() => setGarden({ kind: k })} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={{ width: (colW - 52 - 10) / 2, height: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, borderRadius: 14, backgroundColor: on ? T.choiceActive : T.white, borderWidth: 1.5, borderColor: on ? T.green : 'transparent' }}>
                    <KindMark kind={k} colour={on ? T.green : T.ink} />
                    <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 17, color: T.ink }}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[card, { marginTop: 14, padding: 22 }]}>
              <SizeControl garden={garden} setGarden={setGarden} />
              <GardenDrawing garden={garden} width={colW - 52 - 44} />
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
function KindMark({ kind, colour }: { kind: GardenKind; colour: string }) {
  const s = { stroke: colour, strokeWidth: 1.6, fill: 'none' };
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      {kind === 'sill' && <G><Rect x={2} y={10.5} width={24} height={7} rx={1.5} {...s} /><Circle cx={8} cy={14} r={0.9} fill={colour} /><Circle cx={14} cy={14} r={0.9} fill={colour} /><Circle cx={20} cy={14} r={0.9} fill={colour} /></G>}
      {kind === 'pots' && <G><Circle cx={9.5} cy={12.5} r={6} {...s} /><Circle cx={21} cy={18.5} r={4} {...s} /></G>}
      {kind === 'bed' && <G><Rect x={3} y={8} width={22} height={12} rx={1.5} {...s} /><Line x1={14} y1={8} x2={14} y2={20} {...s} /></G>}
      {kind === 'plot' && <G><Rect x={3} y={4} width={22} height={20} rx={1.5} {...s} /><Line x1={3} y1={14} x2={25} y2={14} {...s} /><Line x1={10.3} y1={4} x2={10.3} y2={24} {...s} /><Line x1={17.6} y1={4} x2={17.6} y2={24} {...s} /></G>}
    </Svg>
  );
}

function SizeControl({ garden, setGarden }: { garden: Garden; setGarden: (p: Partial<GardenInput>) => void }) {
  const list: number[] = garden.kind === 'sill' ? SILLS : garden.kind === 'pots' ? POTS : SIZES[garden.kind].map((_, i) => i);
  const index = garden.kind === 'sill' ? SILLS.indexOf(garden.sill) : garden.kind === 'pots' ? POTS.indexOf(garden.pot) : garden.size;
  const step = (d: number) => {
    const i = Math.max(0, Math.min(list.length - 1, index + d));
    if (garden.kind === 'sill') setGarden({ sill: SILLS[i] });
    else if (garden.kind === 'pots') setGarden({ pot: POTS[i] });
    else setGarden({ size: i });
  };
  const readout = garden.kind === 'sill' ? `${garden.sill} cm` : garden.kind === 'pots' ? `${garden.pot} cm` : `${metres(garden.rows)} × ${metres(garden.cols)}`;
  const title = garden.kind === 'pots' ? 'Pot size' : garden.kind === 'sill' ? 'Box length' : garden.kind === 'bed' ? 'Bed size' : 'Plot size';
  const detail = garden.kind === 'sill' ? `Room for ${garden.capacity} small plants` : garden.kind === 'pots' ? 'Measured across the top' : `${(garden.capacity * 0.09).toFixed(1)} square metres`;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View><Text style={[text.strong, { fontSize: 18 }]}>{title}</Text><Text style={text.muted}>{detail}</Text></View>
        <Text style={{ fontFamily: F.semi, fontSize: 22, color: T.ink }}>{readout}</Text>
      </View>
      <Stepper onLess={() => step(-1)} onMore={() => step(1)} at={index} of={list.length} />
      {garden.kind === 'pots' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[text.strong, { fontSize: 16 }]}>How many pots</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <RoundBtn onPress={() => setGarden({ pots: garden.pots - 1 })} label="Fewer pots"><Minus size={16} color={T.ink} /></RoundBtn>
            <Text style={{ fontFamily: F.semi, fontSize: 17, minWidth: 24, textAlign: 'center' }}>{garden.pots}</Text>
            <RoundBtn onPress={() => setGarden({ pots: garden.pots + 1 })} label="More pots"><Plus size={16} color={T.ink} /></RoundBtn>
          </View>
        </View>
      )}
    </View>
  );
}

/* A notched track with − and + at the ends, standing in for the original's slider. */
function Stepper({ onLess, onMore, at, of }: { onLess: () => void; onMore: () => void; at: number; of: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <RoundBtn onPress={onLess} label="Smaller"><Minus size={16} color={T.ink} /></RoundBtn>
      <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: of }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= at ? T.green : T.hair }} />)}
      </View>
      <RoundBtn onPress={onMore} label="Bigger"><Plus size={16} color={T.ink} /></RoundBtn>
    </View>
  );
}
const RoundBtn = ({ onPress, label, children }: { onPress: () => void; label: string; children: React.ReactNode }) => (
  <Pressable onPress={onPress} accessibilityLabel={label} style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: T.tile, alignItems: 'center', justifyContent: 'center' }}>{children}</Pressable>
);

/* The kind of garden, drawn from above to scale, with its measurements, as on a site plan. */
function GardenDrawing({ garden, width }: { garden: Garden; width: number }) {
  const H = 200;
  if (garden.kind === 'pots') {
    const n = garden.pots, d = Math.min(76, 30 + garden.pot), gap = 16, per = Math.max(1, Math.floor((width + gap) / (d + gap)));
    const rows = Math.ceil(n / per), h = rows * (d + gap) + 24;
    return (
      <Svg width={width} height={h} style={{ marginTop: 16 }}>
        {Array.from({ length: n }, (_, i) => {
          const cx = (i % per) * (d + gap) + d / 2 + 6, cy = Math.floor(i / per) * (d + gap) + d / 2 + 10;
          return (
            <G key={i}>
              <Circle cx={cx + 4} cy={cy + 5} r={d / 2} fill={T.shade} />
              <Circle cx={cx} cy={cy} r={d / 2} fill={T.white} stroke={T.ink} strokeWidth={1.5} />
              <Circle cx={cx} cy={cy} r={d / 2 - 6} fill={T.paper} />
            </G>
          );
        })}
      </Svg>
    );
  }
  if (garden.kind === 'sill') {
    const len = Math.min(width - 20, 80 + garden.sill * 1.7), deep = 46, x0 = (width - len) / 2, y0 = 60;
    return (
      <Svg width={width} height={160} style={{ marginTop: 16 }}>
        <Rect x={x0 - 18} y={y0 - 34} width={len + 36} height={22} fill={T.glass60} stroke={T.ink2} strokeOpacity={0.5} />
        <Rect x={x0 + 4} y={y0 + 5} width={len} height={deep} rx={5} fill={T.shade} />
        <Rect x={x0} y={y0} width={len} height={deep} rx={5} fill={T.white} stroke={T.ink} strokeWidth={1.5} />
        <Rect x={x0 + 5} y={y0 + 5} width={len - 10} height={deep - 10} rx={3} fill={T.paper} />
        <Dim x1={x0} x2={x0 + len} y={y0 + deep + 26} label={`${garden.sill} cm`} />
      </Svg>
    );
  }
  const room = width - 70, cell = Math.max(6, Math.min(26, Math.floor(Math.min(room / garden.cols, (H - 50) / garden.rows))));
  const w = garden.cols * cell, h = garden.rows * cell, x0 = 48 + (room - w) / 2, y0 = 34, board = garden.kind === 'bed' ? 6 : 0;
  return (
    <Svg width={width} height={h + 64} style={{ marginTop: 16 }}>
      {board > 0 && <Rect x={x0 - board + 6} y={y0 - board + 7} width={w + 2 * board} height={h + 2 * board} rx={3} fill={T.shade} />}
      {board > 0 && <Rect x={x0 - board} y={y0 - board} width={w + 2 * board} height={h + 2 * board} rx={3} fill={T.white} stroke={T.ink} strokeWidth={1.25} />}
      <Rect x={x0} y={y0} width={w} height={h} fill={T.paper} stroke={T.ink} strokeWidth={1} strokeDasharray={board ? undefined : '5 3'} />
      {Array.from({ length: garden.cols - 1 }, (_, i) => <Line key={'v' + i} x1={x0 + (i + 1) * cell} y1={y0} x2={x0 + (i + 1) * cell} y2={y0 + h} stroke={T.hair2} strokeWidth={0.6} />)}
      {Array.from({ length: garden.rows - 1 }, (_, i) => <Line key={'h' + i} x1={x0} y1={y0 + (i + 1) * cell} x2={x0 + w} y2={y0 + (i + 1) * cell} stroke={T.hair2} strokeWidth={0.6} />)}
      <Dim x1={x0} x2={x0 + w} y={y0 - board - 14} label={metres(garden.cols)} />
      <SvgText x={x0 - board - 12} y={y0 + h / 2 + 5} textAnchor="end" fontSize={14} fill={T.ink2} fontFamily={SANS}>{metres(garden.rows)}</SvgText>
    </Svg>
  );
}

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
