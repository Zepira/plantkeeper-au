import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { Climate, GardenKind } from '../domain/types';
import { ZONES, zoneOf } from '../domain/windows';
import { Garden, GardenInput, POTS, SILLS, SIZES, metres } from '../domain/garden';
import { climateFor, hasPostcodeData, mapPoints } from '../data/climate';
import { AusMap } from './AusMap';
import { SANS, T, card, go, goText, ground, quiet, quietText, round, text } from './theme';

const KINDS: [GardenKind, string, string][] = [
  ['sill', 'Windowsill', 'A box of herbs or salad'],
  ['pots', 'Pots', 'On a balcony or patio'],
  ['bed', 'Raised bed', 'A framed bed in the yard'],
  ['plot', 'Garden plot', 'Open ground'],
];

export function Setup(props: {
  climate: Climate | null; setClimate: (c: Climate | null) => void;
  garden: Garden; setGarden: (patch: Partial<GardenInput>) => void; onContinue: () => void;
}) {
  const { climate, setClimate, garden, setGarden, onContinue } = props;
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [pc, setPc] = useState(climate?.postcode || '');
  const colW = wide ? Math.min(560, (width - 72) / 2) : Math.min(560, width - 32);
  const zone = climate ? ZONES[zoneOf(climate)] : null;

  const typePc = (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 4);
    setPc(clean);
    if (clean.length === 4) setClimate(climateFor(clean));
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.paper }} contentContainerStyle={{ padding: 16, paddingBottom: 120, alignItems: 'center' }}>
      <View style={{ alignItems: 'center', marginVertical: 20 }}>
        <Text style={text.h1}>PlantKeeper</Text>
        <Text style={[text.muted, { marginTop: 4 }]}>Plan a vegetable, herb and flower garden for where you live in Australia.</Text>
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <View style={[ground, { width: colW }]}>
          <Step n={1} title="Where is your garden?" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 16, minHeight: 48, marginTop: 12 }}>
            <Text style={text.muted}>Postcode</Text>
            <TextInput
              value={pc} onChangeText={typePc} inputMode="numeric" maxLength={4} placeholder="3000"
              accessibilityLabel="Postcode"
              style={{ flex: 1, fontFamily: SANS, fontSize: 17, fontWeight: '600', color: T.ink, paddingVertical: 10, outlineStyle: 'none' } as any}
            />
          </View>
          {climate && zone ? (
            <View style={{ marginTop: 12, gap: 2 }}>
              <Text style={[text.body, { fontWeight: '600' }]}>
                {climate.postcode ? `${climate.postcode}, ${climate.state}` : climate.place} · {zone.name}
              </Text>
              <Text style={text.small}>{zone.blurb}.</Text>
              <Text style={text.small}>
                {climate.demo
                  ? `For now this uses ${climate.place} averages (BOM, ${climate.period}). Your own postcode's climate comes with the postcode data build.`
                  : `${climate.source}, ${climate.period}.`}
              </Text>
            </View>
          ) : (
            <Text style={[text.small, { marginTop: 12 }]}>Type a postcode, or choose a place on the map.</Text>
          )}
          <View style={{ marginTop: 12 }}>
            <AusMap points={mapPoints()} chosen={climate} onPick={c => { setClimate(c); setPc(c.postcode); }} width={colW - 36} />
          </View>
          <Legend />
          {!hasPostcodeData() && <Text style={[text.small, { marginTop: 8 }]}>Dots are the nine BOM stations used until the postcode data is built.</Text>}
        </View>

        <View style={[ground, { width: colW }]}>
          <Step n={2} title="What are you planting in?" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {KINDS.map(([k, name, blurb]) => {
              const on = garden.kind === k;
              return (
                <Pressable key={k} onPress={() => setGarden({ kind: k })} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ width: (colW - 36 - 8) / 2, padding: 14, borderRadius: 16, backgroundColor: on ? '#FFFFFF' : 'rgba(255,255,255,0.5)', borderWidth: 1.5, borderColor: on ? T.green : 'transparent' }}>
                  <Text style={[text.body, { fontWeight: '600' }]}>{name}</Text>
                  <Text style={text.small}>{blurb}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginTop: 12 }}>
            <SizeControl garden={garden} setGarden={setGarden} />
            <GardenDrawing garden={garden} width={colW - 36 - 32} />
          </View>
        </View>
      </View>
      <Pressable onPress={onContinue} disabled={!climate} accessibilityRole="button"
        style={[go, { marginTop: 24, minHeight: 52, paddingHorizontal: 28, opacity: climate ? 1 : 0.4 }]}>
        <Text style={goText}>Choose your plants  →</Text>
      </Pressable>
      {!climate && <Text style={[text.small, { marginTop: 8 }]}>Add a postcode first.</Text>}
    </ScrollView>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[text.body, { fontWeight: '600' }]}>{n}</Text>
      </View>
      <Text style={[text.h2, { fontFamily: undefined }]}>{title}</Text>
    </View>
  );
}

function Legend() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
      {Object.values(ZONES).map(z => (
        <View key={z.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: z.colour }} />
          <Text style={text.small}>{z.name}</Text>
        </View>
      ))}
    </View>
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
  const readout = garden.kind === 'sill' ? `${garden.sill} cm long` : garden.kind === 'pots' ? `${garden.pot} cm across` : `${metres(garden.rows)} × ${metres(garden.cols)}`;
  const detail = garden.kind === 'sill' ? `Room for ${garden.capacity} small plants` : garden.kind === 'pots' ? 'Measured across the top' : `${garden.capacity} squares of 30 cm`;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text style={[text.body, { fontWeight: '600' }]}>{garden.kind === 'pots' ? 'Pot size' : garden.kind === 'sill' ? 'Box length' : garden.kind === 'bed' ? 'Bed size' : 'Plot size'}</Text>
          <Text style={text.small}>{detail}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => step(-1)} style={round} accessibilityLabel="Smaller"><Text style={quietText}>−</Text></Pressable>
          <Text style={[text.body, { fontWeight: '600', minWidth: 96, textAlign: 'center' }]}>{readout}</Text>
          <Pressable onPress={() => step(1)} style={round} accessibilityLabel="Bigger"><Text style={quietText}>+</Text></Pressable>
        </View>
      </View>
      {garden.kind === 'pots' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[text.body, { fontWeight: '600' }]}>Number of pots</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => setGarden({ pots: garden.pots - 1 })} style={round}><Text style={quietText}>−</Text></Pressable>
            <Text style={[text.body, { fontWeight: '600', minWidth: 40, textAlign: 'center' }]}>{garden.pots}</Text>
            <Pressable onPress={() => setGarden({ pots: garden.pots + 1 })} style={round}><Text style={quietText}>+</Text></Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

/* The kind of garden, drawn from above to scale, with its measurements, as on a site plan. */
function GardenDrawing({ garden, width }: { garden: Garden; width: number }) {
  const H = 190;
  if (garden.kind === 'pots') {
    const n = garden.pots, d = Math.min(70, 30 + garden.pot), gap = 14, per = Math.max(1, Math.floor((width + gap) / (d + gap)));
    const rows = Math.ceil(n / per), h = rows * (d + gap) + 20;
    return (
      <Svg width={width} height={h} style={{ marginTop: 12 }}>
        {Array.from({ length: n }, (_, i) => {
          const cx = (i % per) * (d + gap) + d / 2 + 4, cy = Math.floor(i / per) * (d + gap) + d / 2 + 8;
          return (
            <G key={i}>
              <Circle cx={cx + 4} cy={cy + 5} r={d / 2} fill={T.shade} />
              <Circle cx={cx} cy={cy} r={d / 2} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.5} />
              <Circle cx={cx} cy={cy} r={d / 2 - 6} fill={T.paper} />
            </G>
          );
        })}
      </Svg>
    );
  }
  if (garden.kind === 'sill') {
    const len = Math.min(width - 20, 80 + garden.sill * 1.6), deep = 46, x0 = (width - len) / 2, y0 = 60;
    return (
      <Svg width={width} height={160} style={{ marginTop: 12 }}>
        <Rect x={x0 - 18} y={y0 - 34} width={len + 36} height={22} fill="rgba(255,255,255,0.6)" stroke={T.ink2} strokeOpacity={0.5} />
        <Rect x={x0 + 4} y={y0 + 5} width={len} height={deep} rx={5} fill={T.shade} />
        <Rect x={x0} y={y0} width={len} height={deep} rx={5} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.5} />
        <Rect x={x0 + 5} y={y0 + 5} width={len - 10} height={deep - 10} rx={3} fill={T.paper} />
        <Dim x1={x0} x2={x0 + len} y={y0 + deep + 26} label={`${garden.sill} cm`} />
      </Svg>
    );
  }
  const room = width - 60, cell = Math.max(6, Math.min(26, Math.floor(Math.min(room / garden.cols, (H - 50) / garden.rows))));
  const w = garden.cols * cell, h = garden.rows * cell, x0 = 40 + (room - w) / 2, y0 = 30, board = garden.kind === 'bed' ? 5 : 0;
  return (
    <Svg width={width} height={h + 60} style={{ marginTop: 12 }}>
      {board > 0 && <Rect x={x0 - board + 6} y={y0 - board + 7} width={w + 2 * board} height={h + 2 * board} rx={3} fill={T.shade} />}
      {board > 0 && <Rect x={x0 - board} y={y0 - board} width={w + 2 * board} height={h + 2 * board} rx={3} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.25} />}
      <Rect x={x0} y={y0} width={w} height={h} fill={T.paper} stroke={T.ink} strokeWidth={1} strokeDasharray={board ? undefined : '5 3'} />
      {Array.from({ length: garden.cols - 1 }, (_, i) => <Line key={'v' + i} x1={x0 + (i + 1) * cell} y1={y0} x2={x0 + (i + 1) * cell} y2={y0 + h} stroke={T.hair2} strokeWidth={0.5} />)}
      {Array.from({ length: garden.rows - 1 }, (_, i) => <Line key={'h' + i} x1={x0} y1={y0 + (i + 1) * cell} x2={x0 + w} y2={y0 + (i + 1) * cell} stroke={T.hair2} strokeWidth={0.5} />)}
      <Dim x1={x0} x2={x0 + w} y={y0 - board - 12} label={metres(garden.cols)} />
      <SvgText x={x0 - board - 10} y={y0 + h / 2 + 4} textAnchor="end" fontSize={13} fill={T.ink2} fontFamily={SANS}>{metres(garden.rows)}</SvgText>
    </Svg>
  );
}

export function Dim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <G>
      <Line x1={x1} y1={y} x2={x2} y2={y} stroke={T.ink2} strokeWidth={1} />
      <Line x1={x1} y1={y - 4} x2={x1} y2={y + 4} stroke={T.ink2} strokeWidth={1} />
      <Line x1={x2} y1={y - 4} x2={x2} y2={y + 4} stroke={T.ink2} strokeWidth={1} />
      <SvgText x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" fontSize={13} fill={T.ink2} fontFamily={SANS}>{label}</SvgText>
    </G>
  );
}
