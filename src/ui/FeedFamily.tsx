import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { CaretDown, CaretUp, Leaf, ShareNetwork, UsersThree } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import type { FamilyPicture } from '../domain/family';
import { weightWords } from '../domain/harvests';
import type { PlantRecord } from '../domain/schema';
import { PlantGlyph } from './icons';
import { Button, Card, Page, Unverified } from './kit';
import { SANS, T, text } from './theme';

/*
 * Feed my family (M6, PLAN §6): the share of what the family eats that the garden covers, as a range; a 52-week chart
 * of what they eat against what the garden gives; the gaps with sized, timed suggestions; and the surplus weeks.
 * Honesty rules: always a range, beginners see the low end, never "self-sufficient", and say what we can't forecast.
 *
 * The chart: one bar per week (the harvest that feeds you, with what's beyond your need stacked above it in a lighter
 * green, a 2 px surface gap between), a 2 px line for what the family eats, recessive grid, a legend, tap a week for
 * its numbers. The by-food table below is the chart's table view. Colours: theme chartFed / chartSpare (validated).
 */

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Everything a food's plantings should give over the 52 weeks, typical, kg. */
const grown = (f: { supply: { typical: number[] } }) => f.supply.typical.reduce((a, b) => a + b, 0);
const day = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthOf = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { month: 'short', timeZone: 'UTC' });

export function coverageWords(c: { low: number; typical: number }, beginner: boolean): string {
  if (c.typical < 0.005) return 'none yet';
  if (beginner || Math.round(c.low * 100) === Math.round(c.typical * 100)) return `at least ${pct(c.low)}`;
  return `about ${pct(c.low)}–${pct(c.typical)}`;
}

export function FeedFamily(props: {
  picture: FamilyPicture | null; records: Record<string, PlantRecord>; beginner: boolean;
  household: { people: number; assumed: boolean }; ticked: number;
  onSettings: () => void; onBack: () => void; onOpen: (plantId: string) => void;
}) {
  const p = props.picture;
  const nameOf = (id: string) => props.records[id]?.identity.names.au ?? id;
  const [how, setHow] = useState(false);
  const who = props.household.assumed ? 'Two adults, as you haven\'t said who\'s at home' : `${props.household.people} ${props.household.people === 1 ? 'person' : 'people'}`;
  return (
    <Page title="Feed my family" onBack={props.onBack} backLabel="Grow">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <UsersThree size={20} color={T.green} />
          <Text style={[text.body, { flex: 1 }]}>{who}.</Text>
          <Pressable onPress={props.onSettings} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
            <Text style={[text.strong, { color: T.green }]}>Change</Text>
          </Pressable>
        </View>
        {!props.ticked || !p ? (
          <>
            <Text style={text.serif}>What does your family eat?</Text>
            <Text style={text.body}>Tick the foods you eat in Settings › About us, and we'll compare it with what your garden should give, week by week.</Text>
            <Button label="Tick our foods" onPress={props.onSettings} />
          </>
        ) : (
          <>
            <Text style={text.serif}>Your garden covers {coverageWords(p.coverage.veg, props.beginner)} of your vegetables</Text>
            <Text style={text.muted}>
              {p.coverage.fruit.typical > 0.005 ? `And ${coverageWords(p.coverage.fruit, props.beginner)} of your fruit. ` : ''}
              Over the next 52 weeks, counting only what's picked when you need it. A garden rarely feeds a family completely; every bit counts.
            </Text>
            <Unverified note="family amounts and yields are estimates" />
          </>
        )}
      </Card>

      {p && props.ticked > 0 && (
        <>
          <Card>
            <Text style={text.h2} accessibilityRole="header">Each week: what you eat and what the garden gives</Text>
            <Chart picture={p} nameOf={nameOf} />
          </Card>

          {(p.suggestions.length > 0 || p.outOfSeason.length > 0) && (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Leaf size={20} color={T.green} /><Text style={text.h2} accessibilityRole="header">To cover more</Text></View>
              {p.suggestions.map(s => (
                <Pressable key={s.foodId} onPress={() => props.onOpen(s.plantId)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: T.hair }}>
                  <PlantGlyph id={s.plantId} size={18} color={props.records[s.plantId]?.identity.colour ?? T.green} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={text.strong}>{nameOf(s.plantId)}: about {weightWords(s.gapKg * 1000)} short</Text>
                    <Text style={text.body}>
                      {s.plantFrom
                        ? `Add about ${s.m2} m²${s.m2 >= 10 ? ' or more' : ''}; you can plant from ${day(s.plantFrom)}.${s.coverKg < s.gapKg * 0.8 ? ` That covers about ${weightWords(s.coverKg * 1000)}: the rest falls outside its season.` : ''}`
                        : 'It doesn\'t suit your climate by our rules: a friend or neighbour might grow it.'}
                    </Text>
                    <Text style={text.small}>About {weightWords(s.kgPerM2 * 1000)} a m² a crop.</Text>
                  </View>
                </Pressable>
              ))}
              {p.outOfSeason.length > 0 && (
                <Text style={text.small}>
                  Still short of {p.outOfSeason.map(nameOf).map(n => n.toLowerCase()).join(', ')} outside {p.outOfSeason.length === 1 ? 'its' : 'their'} season: planting more now would only add to the glut. Buy, or keep some of the glut (freeze, dry or preserve it).
                </Text>
              )}
              {p.noFigures.length > 0 && (
                <Text style={text.small}>
                  We can't suggest {p.noFigures.map(nameOf).map(n => n.toLowerCase()).join(', ')} yet: we have no yield figures for them.
                </Text>
              )}
            </Card>
          )}

          {p.foods.some(f => f.surplusKg > 0) && (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ShareNetwork size={20} color={T.green} /><Text style={text.h2} accessibilityRole="header">More than you'll eat</Text></View>
              {p.foods.filter(f => f.surplusKg > 0).sort((a, b) => b.surplusKg - a.surplusKg).map(f => {
                const first = p.weeks[f.surplusWeeks[0]]?.start, last = p.weeks[f.surplusWeeks[f.surplusWeeks.length - 1]]?.start;
                const when = first && last ? (monthOf(first) === monthOf(last) ? ` in ${monthOf(first)}` : `, mostly ${monthOf(first)}–${monthOf(last)}`) : '';
                return <Text key={f.id} style={text.body}><Text style={text.strong}>{nameOf(f.id)}: </Text>about {weightWords(f.surplusKg * 1000)} extra{when}.</Text>;
              })}
              <Text style={text.small}>Share it, swap it with friends, or preserve it. Staggering plantings (on the Plan page) spreads a glut out.</Text>
            </Card>
          )}

          <Card>
            <Text style={text.h2} accessibilityRole="header">By food</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={[text.small, { flex: 1 }]}>Food</Text>
              <Text style={[text.small, { width: 80, textAlign: 'right' }]}>You eat</Text>
              <Text style={[text.small, { width: 80, textAlign: 'right' }]}>Garden grows</Text>
              <Text style={[text.small, { width: 96, textAlign: 'right' }]}>Eaten</Text>
            </View>
            {[...p.foods].sort((a, b) => b.needKg - a.needKg).map(f => (
              <View key={f.id} style={{ flexDirection: 'row', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderColor: T.hair }}>
                <Text style={[text.body, { flex: 1 }]}>{nameOf(f.id)}</Text>
                <Text style={[text.body, { width: 80, textAlign: 'right' }]}>{weightWords(f.needKg * 1000)}</Text>
                <Text style={[text.body, { width: 80, textAlign: 'right', color: grown(f) > f.needKg * 2 ? T.amber : T.ink }]}>
                  {!f.forecastable ? '–' : grown(f) < 0.05 ? '–' : weightWords(grown(f) * 1000)}
                </Text>
                <Text style={[text.body, { width: 96, textAlign: 'right', color: T.ink2 }]}>
                  {!f.forecastable ? (f.planted ? 'no figure' : '–') : f.covered.typical < 0.05 ? '–' : props.beginner ? `${weightWords(f.covered.low * 1000)}+` : weightWords(f.covered.typical * 1000)}
                </Text>
              </View>
            ))}
            <Text style={text.small}>Over the next 52 weeks. "Garden grows" is everything it should give; "eaten" counts what you'd eat of it, fresh, from the store or from the freezer and jars, as you keep food (Settings › About us). The rest is spare or spoils. Amber: more than twice what you eat. "No figure": planted, but we have no yield figure to forecast it.</Text>
          </Card>

          <Card>
            <Pressable onPress={() => setHow(!how)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[text.label, { color: T.green }]}>How we worked this out</Text>
              {how ? <CaretUp size={14} color={T.green} /> : <CaretDown size={14} color={T.green} />}
            </Pressable>
            {how && (
              <View style={{ gap: 6 }}>
                <Text style={text.body}>What you eat comes from your answers in About us: who's at home, the foods you tick, and how much. We start from what Australians eat on average and scale it for your household (the same estimate as "Your family's year").</Text>
                <Text style={text.body}>What the garden gives comes from each planting's yield range, spread over its picking weeks. Pumpkins, potatoes and other keepers count for the weeks they store. Your own harvests and season-end answers tune both over time.</Text>
                <Text style={text.body}>A week only counts up to what you eat, so a glut in summer doesn't cover a gap in winter. "Your vegetables" means everything you eat, bought foods included.</Text>
                <Text style={text.body}>It's a guide, not dietary advice.</Text>
              </View>
            )}
          </Card>
        </>
      )}
    </Page>
  );
}

/* ---------- The chart ---------- */

const H = 180, PAD_L = 36, PAD_B = 22, PAD_T = 8;

function Chart({ picture, nameOf }: { picture: FamilyPicture; nameOf: (id: string) => string }) {
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const bars = useMemo(() => picture.weeks.map((wk, k) => {
    const fed = picture.foods.reduce((n, f) => n + Math.min(f.supply.typical[k], f.need[k]), 0);
    const total = Object.values(wk.byFood).reduce((a, b) => a + b, 0);
    return { fed, spare: Math.max(0, total - fed), need: wk.need };
  }), [picture]);
  const max = Math.max(0.1, ...bars.map(b => Math.max(b.fed + b.spare, b.need)));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const plotW = Math.max(0, w - PAD_L - 4), plotH = H - PAD_B - PAD_T;
  const bw = plotW / bars.length;
  const y = (v: number) => PAD_T + plotH - (v / top) * plotH;
  const x = (k: number) => PAD_L + k * bw;
  const line = bars.map((b, k) => `${k ? 'L' : 'M'}${(x(k) + bw / 2).toFixed(1)},${y(b.need).toFixed(1)}`).join(' ');
  // Month labels where each month starts, skipping any that would crowd the one before or run off the right edge.
  const months = picture.weeks.map((wk, k) => ({ k, m: monthOf(wk.start) })).filter((v, i, a) => i === 0 || v.m !== a[i - 1].m)
    .reduce<{ k: number; m: string }[]>((out, v) => (x(v.k) > w - 26 || (out.length && x(v.k) - x(out[out.length - 1].k) < 28) ? out : [...out, v]), []);
  const s = sel != null ? bars[sel] : null;
  const topFoods = sel != null ? Object.entries(picture.weeks[sel].byFood).sort((a, b) => b[1] - a[1]).slice(0, 3) : [];
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Key colour={T.chartFed} label="Harvest you'll eat" />
        <Key colour={T.chartSpare} label="More than you eat" />
        <Key colour={T.ink} label="What you eat of the foods you ticked" line />
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel="Chart of weekly need and harvest; the table below has the same figures">
        {w > 0 && (
          <Svg width={w} height={H}>
            {[0, 1, 2, 3, 4].map(i => i * step).filter(v => v <= top).map(v => (
              <React.Fragment key={v}>
                <Line x1={PAD_L} x2={w} y1={y(v)} y2={y(v)} stroke={T.hair} strokeWidth={1} />
                <SvgText x={PAD_L - 6} y={y(v) + 4} fontSize={10} fontFamily={SANS} fill={T.ink2} textAnchor="end">{v === 0 ? '0' : `${trim(v)} kg`}</SvgText>
              </React.Fragment>
            ))}
            {bars.map((b, k) => {
              const bx = x(k) + 1, bW = Math.max(1, bw - 2);
              const fedH = (b.fed / top) * plotH, spareH = (b.spare / top) * plotH;
              return (
                <React.Fragment key={k}>
                  {fedH > 0 && <Rect x={bx} y={y(b.fed)} width={bW} height={fedH} fill={T.chartFed} opacity={sel == null || sel === k ? 1 : 0.55} />}
                  {spareH > 2 && <Rect x={bx} y={y(b.fed + b.spare)} width={bW} height={spareH - 2} fill={T.chartSpare} opacity={sel == null || sel === k ? 1 : 0.55} />}
                </React.Fragment>
              );
            })}
            <Path d={line} stroke={T.ink} strokeWidth={2} fill="none" />
            {months.map(({ k, m }) => (
              <SvgText key={k} x={x(k) + 2} y={H - 6} fontSize={10} fontFamily={SANS} fill={T.ink2}>{m}</SvgText>
            ))}
            {sel != null && <Line x1={x(sel) + bw / 2} x2={x(sel) + bw / 2} y1={PAD_T} y2={PAD_T + plotH} stroke={T.ink2} strokeWidth={1} />}
            {bars.map((_, k) => (
              <Rect key={`hit${k}`} x={x(k)} y={0} width={bw} height={H} fill={T.white} opacity={0.001}
                onPress={() => setSel(sel === k ? null : k)} accessibilityLabel={`Week of ${day(picture.weeks[k].start)}`} />
            ))}
          </Svg>
        )}
      </View>
      <Text style={text.small}>
        {s && sel != null
          ? `Week of ${day(picture.weeks[sel].start)}: you eat about ${weightWords(s.need * 1000)}; the garden gives ${weightWords((s.fed + s.spare) * 1000)}${topFoods.length ? ` (${topFoods.map(([id, kg]) => `${nameOf(id).toLowerCase()} ${weightWords(kg * 1000)}`).join(', ')})` : ''}.`
          : 'Tap a week for its numbers. Typical figures; the ranges are in the table below.'}
      </Text>
    </View>
  );
}

function Key({ colour, label, line }: { colour: string; label: string; line?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={line ? { width: 16, height: 2, backgroundColor: colour } : { width: 12, height: 12, borderRadius: 3, backgroundColor: colour }} />
      <Text style={text.small}>{label}</Text>
    </View>
  );
}

const trim = (v: number) => (v >= 10 ? Math.round(v).toString() : (Math.round(v * 10) / 10).toString());
function niceStep(max: number): number {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw) ?? raw;
}
