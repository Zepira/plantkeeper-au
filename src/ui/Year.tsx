import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Line, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { ArrowsHorizontal, Play, Snowflake, Stop as StopIcon } from 'phosphor-react-native';
import SunCalc from 'suncalc';
import type { Batch } from '../domain/succession';
import type { Climate, Cycle, Plant } from '../domain/types';
import { YEAR_W, muggyAt } from '../domain/windows';
import { colourOf } from '../domain/plants';
import { MONTHS, dateOfWeek, monthWeek, shortDate, todayWeek } from './util';
import { F, SANS, SANS_SEMI, T, card, text } from './theme';

function daylight(week: number, c: Climate) {
  const t = SunCalc.getTimes(dateOfWeek(week), c.lat, c.lon);
  const h = (t.sunset.getTime() - t.sunrise.getTime()) / 3600000;
  return Number.isFinite(h) ? h : 12;
}
const clampWeek = (w: number) => (Number.isFinite(w) ? Math.max(0, Math.min(YEAR_W, w)) : todayWeek());

/*
 * The year, after the original: one rounded bar per plant (pale while in punnets, green while growing, the plant's own
 * colour while ready to pick), a draggable knob on the chosen week, and the climate shaded behind. The original drew one
 * last-frost line; here the line is drawn only where the postcode actually gets frost, and hot and humid months are
 * shaded too.
 */
export function Year({ plants, cycles, batches, climate, week, setWeek, width }: {
  plants: Plant[]; cycles: Record<string, Cycle | null>; batches?: Record<string, Batch[]>; climate: Climate; week: number; setWeek: (w: number) => void; width: number;
}) {
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const area = useRef<any>(null);
  const left = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const narrow = width < 560;
  const labelW = narrow ? 8 : 120, padR = 8, headH = 40, rowH = narrow ? 54 : 60;
  const plotW = Math.max(120, width - labelW - padR), bodyH = Math.max(1, plants.length) * rowH + 12, H = headH + bodyH + 34;
  const x = (w: number) => labelW + (clampWeek(w) / YEAR_W) * plotW;

  /* Drag or tap anywhere on the chart. The position is read from the pointer against the chart's own place on the page,
     because react-native-web gives no locationX for presses (that is what showed "Invalid Date"). */
  const fromEvent = (e: GestureResponderEvent) => {
    const ne = e.nativeEvent as unknown as { clientX?: number; pageX?: number };
    const px = Platform.OS === 'web' && typeof ne.clientX === 'number' ? ne.clientX : ne.pageX ?? NaN;
    const w = ((px - left.current - labelW) / plotW) * YEAR_W;
    if (Number.isFinite(w)) setWeek(clampWeek(w));
  };
  const grant = (e: GestureResponderEvent) => {
    const ne = e.nativeEvent as unknown as { clientX?: number; pageX?: number };
    const px = Platform.OS === 'web' && typeof ne.clientX === 'number' ? ne.clientX : ne.pageX ?? NaN;
    area.current?.measureInWindow((xw: number) => {
      left.current = xw;
      const w = ((px - xw - labelW) / plotW) * YEAR_W;
      if (Number.isFinite(w)) setWeek(clampWeek(w));
    });
  };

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

  const bandY = narrow ? 24 : (rowH - 38) / 2, bandH = narrow ? 24 : 38;
  const bar = (key: string, from: number, to: number, fill: string, capL: boolean, capR: boolean, slot = 0, slots = 1) => {
    const a = ((from % YEAR_W) + YEAR_W) % YEAR_W, len = to - from;
    if (!(len > 0)) return null;
    const parts: [number, number, boolean, boolean][] = a + len <= YEAR_W ? [[a, a + len, capL, capR]] : [[a, YEAR_W, capL, false], [0, a + len - YEAR_W, false, capR]];
    return parts.map(([f, t, l, r], i) => {
      const gap = slots > 1 ? 2 : 0, h = (bandH - gap * (slots - 1)) / slots, y = bandY + slot * (h + gap);
      const x0 = x(f), w = Math.max(3, x(t) - x0), rl = l ? Math.min(10, w / 2, h / 2) : 0, rr = r ? Math.min(10, w / 2, h / 2) : 0;
      const d = `M${x0 + rl},${y}H${x0 + w - rr}${rr ? `a${rr},${rr} 0 0 1 ${rr},${rr}` : ''}V${y + h - rr}${rr ? `a${rr},${rr} 0 0 1 ${-rr},${rr}` : ''}H${x0 + rl}${rl ? `a${rl},${rl} 0 0 1 ${-rl},${-rl}` : ''}V${y + rl}${rl ? `a${rl},${rl} 0 0 1 ${rl},${-rl}` : ''}Z`;
      return <Path key={key + i} d={d} fill={fill} />;
    });
  };

  const month = dateOfWeek(week).getMonth(), now = todayWeek();
  const frostWeek = climate.lastFrost != null ? climate.lastFrost / 7 : null;
  const hot = climate.tmax.map(t => (t >= 30 ? Math.min(0.16, (t - 29) / 20) : 0));
  const muggy = useMemo(() => MONTHS.map((_, m) => muggyAt(climate, monthWeek(m) + 2)), [climate]);
  const hours = daylight(week, climate);

  return (
    <View style={card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <Text style={text.serif}>Your year</Text>
        <Pressable onPress={play} accessibilityLabel={playing ? 'Stop' : 'Play the year'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, minHeight: 44, borderRadius: 999 }}>
          {playing ? <StopIcon size={18} weight="fill" color={T.ink} /> : <Play size={18} weight="fill" color={T.ink} />}
          <Text style={{ fontFamily: F.semi, fontSize: 18, color: T.ink }}>{playing ? 'Stop' : 'Play the year'}</Text>
        </Pressable>
      </View>
      <View
        ref={area}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={grant}
        onResponderMove={fromEvent}
        accessibilityRole="adjustable"
        accessibilityLabel={`Week of the year: ${shortDate(dateOfWeek(week))}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={ev => setWeek(clampWeek(week + (ev.nativeEvent.actionName === 'increment' ? 1 : -1)))}
        style={{ marginTop: 16, position: 'relative', cursor: 'ew-resize', userSelect: 'none' } as any}
      >
        <Svg width={width} height={H}>
          <Defs>
            <LinearGradient id="frost" x1="0" x2="1" y1="0" y2="0">
              <Stop offset="0" stopColor={T.frost} stopOpacity="0" />
              <Stop offset="1" stopColor={T.frost} stopOpacity="0.22" />
            </LinearGradient>
          </Defs>
          {MONTHS.map((name, m) => {
            const from = x(monthWeek(m)), to = m === 11 ? x(YEAR_W) : x(monthWeek(m + 1));
            return (
              <G key={name}>
                {hot[m] > 0 && <Rect x={from} y={headH} width={to - from} height={bodyH} fill={T.heat} fillOpacity={hot[m]} />}
                {muggy[m] && <Rect x={from} y={headH} width={to - from} height={bodyH} fill={T.humid} fillOpacity={0.1} />}
                <Line x1={from} y1={headH} x2={from} y2={headH + bodyH} stroke={T.hair} strokeWidth={1.5} />
                <SvgText x={(from + to) / 2} y={22} textAnchor="middle" fontSize={17} fill={m === month ? T.ink : T.ink2} fontFamily={m === month ? SANS_SEMI : SANS}>{narrow ? name[0] : name}</SvgText>
              </G>
            );
          })}
          <Line x1={x(YEAR_W)} y1={headH} x2={x(YEAR_W)} y2={headH + bodyH} stroke={T.hair} strokeWidth={1.5} />
          {frostWeek != null && (
            <G>
              <Rect x={Math.max(x(0), x(frostWeek) - 90)} y={headH} width={Math.min(90, x(frostWeek) - x(0))} height={bodyH} fill="url(#frost)" />
              <Line x1={x(frostWeek)} y1={headH - 4} x2={x(frostWeek)} y2={headH + bodyH + 4} stroke={T.frost} strokeWidth={1.5} strokeDasharray="4 4" />
            </G>
          )}
          {plants.map((p, i) => {
            const c = cycles[p.id];
            return (
              <G key={p.id} y={headH + 6 + i * rowH}>
                {narrow
                  ? <SvgText x={labelW + 2} y={16} fontSize={15} fill={T.ink} fontFamily={SANS_SEMI}>{p.name}{c ? '' : ' (not suited here)'}</SvgText>
                  : <SvgText x={0} y={rowH / 2 + 6} fontSize={19} fill={c ? T.ink : T.ink2} fontFamily={SANS}>{p.name}</SvgText>}
                {c ? (
                  <G>
                    {(batches?.[p.id]?.length ? batches[p.id].map(b => b.cycle) : [c]).map((cy, k, all) => (
                      <G key={k}>
                        {cy.punnets != null && bar(`a${k}`, cy.punnets, cy.out, T.punnets, true, false, k, all.length)}
                        {bar(`b${k}`, cy.out, cy.pickStart, T.grow, cy.punnets == null, false, k, all.length)}
                        {bar(`c${k}`, cy.pickStart, cy.pickEnd, colourOf(p), false, true, k, all.length)}
                      </G>
                    ))}
                  </G>
                ) : !narrow && <SvgText x={labelW + 8} y={rowH / 2 + 5} fontSize={14} fill={T.ink2} fontFamily={SANS}>Not suited to this climate</SvgText>}
              </G>
            );
          })}
          <G x={x(now)} y={headH + bodyH + 6}>
            <Path d="M0,0 L6,9 L-6,9 Z" fill={T.ink2} />
            <SvgText y={26} textAnchor="middle" fontSize={16} fill={T.ink2} fontFamily={SANS}>Today</SvgText>
          </G>
          <Line x1={x(week)} y1={headH - 8} x2={x(week)} y2={headH + bodyH + 4} stroke={T.ink} strokeWidth={2.5} strokeLinecap="round" />
        </Svg>
        {frostWeek != null && (
          <View pointerEvents="none" style={{ position: 'absolute', left: x(frostWeek) - 8, top: headH + bodyH + 8 }}>
            <Snowflake size={16} color={T.frost} weight="bold" />
          </View>
        )}
        <View pointerEvents="none" style={{ position: 'absolute', left: x(week) - 28, top: headH + bodyH / 2 - 28, width: 56, height: 56, borderRadius: 999, backgroundColor: T.white, alignItems: 'center', justifyContent: 'center', shadowColor: T.shadow, shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}>
          <ArrowsHorizontal size={22} color={T.ink} />
        </View>
      </View>
      <View style={{ borderTopWidth: 1, borderColor: T.hair, marginTop: 10, paddingTop: 16, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
        <Text style={text.strong}>{shortDate(dateOfWeek(week))}: {Math.floor(hours)} h {String(Math.round((hours % 1) * 60)).padStart(2, '0')} min of daylight</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'center', flexShrink: 1 }}>
          {frostWeek != null && <Legend swatch={<View style={{ width: 0, height: 16, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: T.frost }} />} word="Last frost" />}
          <Legend swatch={<Swatch c={T.punnets} />} word="In punnets" />
          <Legend swatch={<Swatch c={T.grow} />} word="Growing" />
          <Legend swatch={<Swatch c={T.pick} />} word="Ready to pick" />
          {hot.some(h => h > 0) && <Legend swatch={<Swatch c={T.heat} faint />} word="Hot" />}
          {muggy.some(Boolean) && <Legend swatch={<Swatch c={T.humid} faint />} word="Humid" />}
        </View>
      </View>
    </View>
  );
}

const Swatch = ({ c, faint }: { c: string; faint?: boolean }) => <View style={{ width: 28, height: 14, borderRadius: 6, backgroundColor: c, opacity: faint ? 0.35 : 1 }} />;
const Legend = ({ swatch, word }: { swatch: React.ReactNode; word: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{swatch}<Text style={[text.body, { fontSize: 16 }]}>{word}</Text></View>
);
