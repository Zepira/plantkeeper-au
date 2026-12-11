import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import SunCalc from 'suncalc';
import type { Climate, Cycle, Plant } from '../domain/types';
import { YEAR_W, muggyAt } from '../domain/windows';
import { COLOUR } from '../domain/plants';
import { MONTHS, dateOfWeek, monthWeek, shortDate, todayWeek } from './util';
import { SANS, T, ground, quiet, quietText, text } from './theme';

function daylight(week: number, c: Climate) {
  const t = SunCalc.getTimes(dateOfWeek(week), c.lat, c.lon);
  const h = (t.sunset.getTime() - t.sunrise.getTime()) / 3600000;
  return Number.isFinite(h) ? h : 12;
}

/* The year: one bar per plant (in punnets, growing, ready to pick), with the frosty, hot and humid parts of the year shaded
   from the postcode's own climate. In the original a single last-frost line did that job; here frost may never come. */
export function Year({ plants, cycles, climate, week, setWeek, width }: {
  plants: Plant[]; cycles: Record<string, Cycle | null>; climate: Climate; week: number; setWeek: (w: number) => void; width: number;
}) {
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const narrow = width < 520;
  const labelW = narrow ? 8 : 108, padR = 14, sunH = 34, headH = 34 + sunH, rowH = narrow ? 50 : 38;
  const plotW = Math.max(120, width - labelW - padR), bodyH = Math.max(1, plants.length) * rowH + 10, H = headH + bodyH + 30;
  const x = (w: number) => labelW + (Math.max(0, Math.min(YEAR_W, w)) / YEAR_W) * plotW;

  const sun = useMemo(() => {
    const hours = Array.from({ length: 53 }, (_, w) => daylight(w, climate));
    const lo = Math.min(...hours), hi = Math.max(...hours), base = 34 + sunH - 4;
    const y = (h: number) => base - ((h - lo) / Math.max(0.5, hi - lo)) * (sunH - 12);
    const pts = hours.map((h, w) => `${x(w).toFixed(1)},${y(h).toFixed(1)}`);
    return { line: `M${pts.join(' L')}`, area: `M${x(0)},${base} L${pts.join(' L')} L${x(52)},${base} Z`, hours };
  }, [climate, width]);

  const play = () => {
    if (playing) { cancelAnimationFrame(raf.current); setPlaying(false); setWeek(todayWeek()); return; }
    setPlaying(true);
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 8000);
      setWeek(t * YEAR_W);
      if (t < 1) raf.current = requestAnimationFrame(tick); else { setPlaying(false); setWeek(todayWeek()); }
    };
    raf.current = requestAnimationFrame(tick);
  };

  const bandY = narrow ? 22 : rowH / 2 - 12, bandH = narrow ? 20 : 24;
  const piece = (key: string, from: number, to: number, fill: string, stroke?: string) => {
    const parts: [number, number][] = [];
    const a = ((from % YEAR_W) + YEAR_W) % YEAR_W, len = to - from;
    if (len <= 0) return null;
    if (a + len <= YEAR_W) parts.push([a, a + len]); else { parts.push([a, YEAR_W]); parts.push([0, a + len - YEAR_W]); }
    return parts.map(([f, t], i) => (
      <Rect key={key + i} x={x(f)} y={bandY} width={Math.max(3, x(t) - x(f))} height={bandH} rx={6} fill={fill} stroke={stroke} strokeWidth={stroke ? 1 : 0} />
    ));
  };

  const month = dateOfWeek(week).getMonth(), now = todayWeek();
  const frosty = climate.frostDays.map(n => Math.min(0.3, n / 25));
  const hot = climate.tmax.map(t => (t >= 30 ? Math.min(0.25, (t - 29) / 16) : 0));
  const muggy = MONTHS.map((_, m) => muggyAt(climate, monthWeek(m) + 2));

  return (
    <View style={ground}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <Text style={text.h2}>Your year</Text>
        <Pressable onPress={play} style={[quiet, { backgroundColor: 'rgba(255,255,255,0.62)' }]} accessibilityLabel={playing ? 'Stop' : 'Play the year'}>
          <Text style={quietText}>{playing ? '■ Stop' : '▶ Play the year'}</Text>
        </Pressable>
      </View>
      <Pressable onPress={e => { const lx = e.nativeEvent.locationX; setWeek(Math.max(0, Math.min(YEAR_W, ((lx - labelW) / plotW) * YEAR_W))); }} accessibilityRole="adjustable" accessibilityLabel="Week of the year. Tap the chart to choose a week.">
        <Svg width={width} height={H}>
          <Path d={sun.area} fill="rgba(201,154,46,0.16)" />
          <Path d={sun.line} fill="none" stroke="#B98A1E" strokeWidth={1.5} />
          {!narrow && <SvgText x={labelW - 12} y={34 + sunH - 9} textAnchor="end" fontSize={13} fill={T.sage2} fontFamily={SANS}>Daylight</SvgText>}
          {MONTHS.map((name, m) => {
            const from = x(monthWeek(m)), to = m === 11 ? x(YEAR_W) : x(monthWeek(m + 1));
            return (
              <G key={name}>
                {frosty[m] > 0.01 && <Rect x={from} y={headH} width={to - from} height={bodyH} fill={T.frost} fillOpacity={frosty[m]} />}
                {hot[m] > 0 && <Rect x={from} y={headH} width={to - from} height={bodyH} fill={T.heat} fillOpacity={hot[m]} />}
                {muggy[m] && <Rect x={from} y={headH} width={to - from} height={bodyH} fill={T.humid} fillOpacity={0.16} />}
                <Line x1={from} y1={headH} x2={from} y2={headH + bodyH} stroke={T.sageHair} strokeWidth={1} />
                <SvgText x={(from + to) / 2} y={22} textAnchor="middle" fontSize={13} fontWeight={m === month ? '600' : '400'} fill={m === month ? T.ink : T.sage2} fontFamily={SANS}>{narrow ? name[0] : name}</SvgText>
              </G>
            );
          })}
          {plants.map((p, i) => {
            const c = cycles[p.id];
            return (
              <G key={p.id} y={headH + 5 + i * rowH}>
                {narrow
                  ? <SvgText x={labelW + 2} y={15} fontSize={15} fontWeight="600" fill={T.ink} fontFamily={SANS}>{p.name}{c ? '' : ' (not suited here)'}</SvgText>
                  : <SvgText x={labelW - 12} y={rowH / 2 + 5} textAnchor="end" fontSize={15} fill={c ? T.ink : T.ink2} fontFamily={SANS}>{p.name}</SvgText>}
                {c ? (
                  <G>
                    {c.punnets != null && piece('a', c.punnets, c.out, T.punnets, 'rgba(29,29,31,0.12)')}
                    {piece('b', c.out, c.pickStart, T.grow)}
                    {piece('c', c.pickStart, c.pickEnd, COLOUR[p.id] || '#B8923A')}
                  </G>
                ) : !narrow && <SvgText x={labelW + 6} y={rowH / 2 + 5} fontSize={13} fill={T.ink2} fontFamily={SANS}>Not suited to this climate</SvgText>}
              </G>
            );
          })}
          <G x={x(now)} y={headH + bodyH + 4}>
            <Path d="M0,0 L5,8 L-5,8 Z" fill={T.sage2} />
            <SvgText y={21} textAnchor="middle" fontSize={13} fill={T.sage2} fontFamily={SANS}>Today</SvgText>
          </G>
          <Line x1={x(week)} y1={30} x2={x(week)} y2={headH + bodyH + 2} stroke={T.ink} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
        <Text style={[text.body, { fontWeight: '600' }]}>{shortDate(dateOfWeek(week))}: {Math.floor(daylight(week, climate))} h {String(Math.round((daylight(week, climate) % 1) * 60)).padStart(2, '0')} min of daylight</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {[[T.punnets, 'In punnets'], [T.grow, 'Growing'], ['#C2452D', 'Ready to pick'], [T.frost, 'Frosty'], [T.heat, 'Hot'], [T.humid, 'Humid']].map(([c, w]) => (
            <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 18, height: 10, borderRadius: 4, backgroundColor: c, opacity: w === 'Frosty' || w === 'Hot' || w === 'Humid' ? 0.45 : 1, borderWidth: w === 'In punnets' ? 1 : 0, borderColor: T.hair2 }} />
              <Text style={text.small}>{w}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
