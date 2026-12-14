import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Pause, Play } from 'phosphor-react-native';

import { type SeasonSun, sunSeasonOf } from '../domain/checkPlan';
import { type ISODate, toDay } from '../domain/dates';
import { type Area, type Garden, corners, gardenBounds, isPlanting, outline } from '../domain/gardenMap';
import { dayOfYear, drawnOn, monthLists, shadows } from '../domain/picture';
import type { Planting } from '../domain/plantings';
import type { PlantRecord } from '../domain/schema';
import type { Casters } from '../domain/shade';
import type { Climate } from '../domain/types';
import { PlantGlyph } from './icons';
import { MonthBar, monthIndex, monthsFrom } from './MonthBar';
import { F, T, card, chip, text } from './theme';

/*
 * The picture view (U5): the garden as it looks in the month picked, look only. Plants at their size for that day
 * (seedlings small, flowers and fruit shown), shadows for a time of day, each bed's sun hours for the season, a play
 * button that steps through the months, and beside it the month's lists: to do, to pick, in flower.
 */
const FILL: Partial<Record<Area['kind'], string>> = {
  bed: T.soil, plot: T.soil, pot: T.terracotta, bag: T.terracotta, box: T.terracotta, 'pot garden': T.pathFill,
  house: T.houseFill, shed: T.timber, path: T.pathFill, 'existing tree': T.canopy, vertical: T.timber, tree: T.soil,
};
const HOURS = [{ h: 9, label: 'Morning' }, { h: 12, label: 'Midday' }, { h: 15, label: 'Afternoon' }] as const;

function shapeEl(a: Area) {
  const fill = FILL[a.kind] ?? T.hair2;
  if (a.shape === 'line') {
    const o = outline(a)!;
    return o.slice(1).map((q, i) => <Line key={`${a.id}-${i}`} x1={o[i].x} y1={o[i].y} x2={q.x} y2={q.y} stroke={T.timber} strokeWidth={10} strokeLinecap="round" />);
  }
  if (a.shape === 'circle') return <Circle key={a.id} cx={a.x} cy={a.y} r={a.diameterCm! / 2} fill={fill} stroke={T.soilEdge} strokeWidth={a.kind === 'existing tree' ? 0 : 2} />;
  const pts = (outline(a) ?? corners(a)).map(p => `${p.x},${p.y}`).join(' ');
  return <Polygon key={a.id} points={pts} fill={fill} stroke={isPlanting(a) ? T.soilEdge : T.hair2} strokeWidth={2} />;
}

export function PictureView(props: {
  garden: Garden; plantings: Planting[]; records: Record<string, PlantRecord>; climate: Climate; lat?: number; casters?: Casters;
  sun?: Record<string, SeasonSun>; today: ISODate; day: ISODate; setDay: (d: ISODate) => void;
}) {
  const { garden, plantings, records, climate, today, day } = props;
  const [hour, setHour] = useState<number | null>(12);
  const [playing, setPlaying] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const areas = Object.values(garden.areas);
  const b = gardenBounds(areas, 80);
  const shade = useMemo(() => (hour != null && props.lat != null ? shadows(garden, props.casters ?? {}, props.lat, day, hour) : null), [garden, props.casters, props.lat, day, hour]);
  const season = sunSeasonOf(dayOfYear(day));

  // Play: step a month at a time through the twelve, then stop.
  const { setDay } = props;
  useEffect(() => {
    if (!playing) return undefined;
    const months = monthsFrom(today);
    const t = setInterval(() => {
      const i = monthIndex(today, day) + 1;
      if (i >= months.length) { setPlaying(false); return; }
      setDay(months[i].day);
    }, 1200);
    return () => clearInterval(t);
  }, [playing, day, today, setDay]);

  const order: Area['kind'][] = ['path', 'pot garden', 'plot', 'bed', 'box', 'bag', 'pot', 'tree', 'vertical', 'shed', 'house', 'fence', 'existing tree'];
  const sorted = [...areas].sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind));
  const below = sorted.filter(a => a.kind !== 'existing tree' && a.kind !== 'house' && a.kind !== 'shed');
  const above = sorted.filter(a => a.kind === 'existing tree' || a.kind === 'house' || a.kind === 'shed');
  const unit = Math.max(b.maxX - b.minX, b.maxY - b.minY) / 100; // cm per 1% of the view, for labels and dots

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, margin: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: T.sage }}
        onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} accessibilityLabel={`Picture of ${garden.name} on ${day}`}>
        {box.w > 0 && (
          <Svg width={box.w} height={box.h} viewBox={`${b.minX} ${b.minY} ${b.maxX - b.minX} ${b.maxY - b.minY}`}>
            {below.map(shapeEl)}
            {plantings.map(p => {
              const r = records[p.plantId], a = garden.areas[p.areaId];
              if (!r || !a) return null;
              const d = drawnOn(p, r, climate, day, a.shape === 'circle' ? a.diameterCm : undefined);
              if (!d.shapes.length) return null;
              const colour = r.identity.colour ?? T.plantFallback;
              return (
                <G key={p.id} transform={`translate(${a.x} ${a.y}) rotate(${a.rotation})`}>
                  {d.shapes.map((f, i) => {
                    const dot = Math.max(2, unit * 0.5);
                    const marks = d.stage === 'flowering' ? T.bloom : d.stage === 'picking' ? T.pick : null;
                    const body = f.kind === 'circle'
                      ? <Circle cx={f.x} cy={f.y} r={f.r} fill={colour} opacity={0.9} stroke={T.canopyEdge} strokeWidth={1} />
                      : <Rect x={f.x - f.w / 2} y={f.y - f.h / 2} width={f.w} height={f.h} rx={4} fill={colour} opacity={0.85} />;
                    const r0 = f.kind === 'circle' ? f.r * 0.5 : Math.min(f.w, f.h) * 0.25;
                    return (
                      <G key={i}>
                        {body}
                        {marks && [0, 2.1, 4.2].map(k => <Circle key={k} cx={f.x + r0 * Math.cos(k)} cy={f.y + r0 * Math.sin(k)} r={dot} fill={marks} />)}
                      </G>
                    );
                  })}
                </G>
              );
            })}
            {shade?.polygons.map(s => <Polygon key={`sh-${s.areaId}`} points={s.points.map(p => `${p.x},${p.y}`).join(' ')} fill={T.picShadow} />)}
            {above.map(shapeEl)}
            {props.sun && areas.filter(isPlanting).filter(a => a.kind !== 'pot' && props.sun![a.id]).map(a => (
              <SvgText key={`sun-${a.id}`} x={a.x} y={a.y} fontSize={unit * 2.2} fill={T.ink} fontFamily={F.semi} textAnchor="middle">
                {`${Math.round(props.sun![a.id][season])} h sun`}
              </SvgText>
            ))}
          </Svg>
        )}
        <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {HOURS.map(o => (
            <Pressable key={o.h} onPress={() => setHour(o.h)} accessibilityRole="radio" accessibilityState={{ selected: hour === o.h }}
              style={[chip, { height: 36, backgroundColor: hour === o.h ? T.green : T.card }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: hour === o.h ? T.white : T.ink }}>{o.label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setHour(null)} accessibilityRole="radio" accessibilityState={{ selected: hour == null }}
            style={[chip, { height: 36, backgroundColor: hour == null ? T.green : T.card }]}>
            <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: hour == null ? T.white : T.ink }}>No shadows</Text>
          </Pressable>
        </View>
        {shade && !shade.up && <Text style={[text.small, { position: 'absolute', top: 54, left: 14 }]}>The sun isn’t up yet at this time.</Text>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => { if (!playing && monthIndex(today, day) >= 11) setDay(today); setPlaying(p => !p); }} accessibilityRole="button"
          accessibilityLabel={playing ? 'Pause' : 'Play through the year'} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          {playing ? <Pause size={22} color={T.green} weight="fill" /> : <Play size={22} color={T.green} weight="fill" />}
        </Pressable>
        <View style={{ flex: 1 }}><MonthBar today={today} value={toDay(day) < toDay(today) ? today : day} onChange={d => { setPlaying(false); setDay(d); }} /></View>
      </View>
    </View>
  );
}

/** The month's lists beside the picture: to do, to pick, in flower. */
export function MonthLists(props: { garden: Garden; plantings: Planting[]; records: Record<string, PlantRecord>; climate: Climate; today: ISODate; day: ISODate }) {
  const { records } = props;
  const m = useMemo(() => monthLists(props.garden, props.plantings, records, props.climate, props.day, props.today),
    [props.garden, props.plantings, records, props.climate, props.day, props.today]);
  const label = monthsFrom(props.today)[monthIndex(props.today, props.day)];
  const names = (ids: string[]) => ids.map(id => (
    <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 }}>
      <PlantGlyph id={id} size={18} color={records[id]?.identity.colour ?? T.green} />
      <Text style={text.body}>{records[id]?.identity.names.au ?? id}</Text>
    </View>
  ));
  const more = Math.max(0, m.toDo.length - 10);
  const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return (
    <View style={[card, { padding: 18, gap: 10, flex: 1 }]}>
      <Text style={text.h2} accessibilityRole="header">{monthIndex(props.today, props.day) === 0 ? 'This month' : `${label.label}${label.year ? ` ${label.year}` : ''}`}</Text>
      <Text style={text.label}>To do</Text>
      {m.toDo.length ? m.toDo.slice(0, 10).map((j, i) => <View key={i} style={{ gap: 0 }}>
        <Text style={text.body}>{j.title}</Text>
        <Text style={text.small}>{j.times > 1 ? `${j.times} times from ${short(j.date)}` : short(j.date)}</Text>
      </View>) : <Text style={text.small}>Nothing planned.</Text>}
      {more > 0 && <Text style={text.small}>and {more} more</Text>}
      <Text style={text.label}>To pick</Text>
      {m.toPick.length ? names(m.toPick) : <Text style={text.small}>Nothing ready yet.</Text>}
      <Text style={text.label}>In flower</Text>
      {m.inFlower.length ? names(m.inFlower) : <Text style={text.small}>No food crops flowering.</Text>}
      <Text style={text.small}>Flowers bring bees and other pollinators. Sizes, flowering and picking times are estimates from draft plant details.</Text>
    </View>
  );
}
