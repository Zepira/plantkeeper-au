import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { ArrowCounterClockwise, CaretDown, CaretUp, Leaf, Scales, ShareNetwork, UsersThree } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import type { Idea } from '../domain/evenOut';
import { type FamilyPicture, type TooMuch, runway, yearSummary } from '../domain/family';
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
  /** Plan health: crops grown past what's eaten or kept, with about how many would do. */
  tooMuch?: TooMuch[];
  /** They share or swap spare food (the wording for spare). */
  share?: boolean;
  onSettings: () => void; onBack: () => void; onOpen: (plantId: string) => void;
  /** The growing summary (ADR 0016): what this garden could give, planned afresh. */
  onSummary?: () => void;
  /** Even it out: work out ideas that cover more of the year (slow on a big garden), make one, take it back. */
  onEvenOut?: () => Idea[]; onApply?: (idea: Idea) => void; onUndo?: () => void;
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
            <Text style={text.body}>Say what you eat in Settings › About us, and we'll compare it with what your garden should give, week by week.</Text>
            <Button label="What we eat" onPress={props.onSettings} />
          </>
        ) : (
          <>
            <Text style={text.serif}>Your garden covers {coverageWords(p.coverage.veg, props.beginner)} of your vegetables</Text>
            <Text style={text.muted}>
              {p.coverage.fruit.typical > 0.005 ? `And ${coverageWords(p.coverage.fruit, props.beginner)} of your fruit. ` : ''}
              Over the next 52 weeks, counting what you'd eat fresh or from the store, freezer and jars. A garden rarely feeds a family completely; every bit counts.
            </Text>
            {props.onSummary && <Button kind="quiet" label="What could this garden give? Plan it afresh" onPress={props.onSummary} />}
            <Unverified note="family amounts and yields are estimates" />
          </>
        )}
      </Card>

      {p && props.ticked > 0 && (
        <>
          <Card>
            <Text style={text.h2} accessibilityRole="header">Each week: what you eat and what the garden gives</Text>
            <Chart picture={p} nameOf={nameOf} />
            <YearWords picture={p} />
          </Card>

          {props.onEvenOut && <EvenItOut picture={p} nameOf={nameOf} onEvenOut={props.onEvenOut} onApply={props.onApply} onUndo={props.onUndo} />}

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
                const less = props.tooMuch?.find(t => t.plantId === f.id);
                return (
                  <Text key={f.id} style={text.body}>
                    <Text style={text.strong}>{nameOf(f.id)}: </Text>about {weightWords(f.surplusKg * 1000)} extra{when}.
                    {less ? ` About ${less.enough} ${less.enough === 1 ? 'planting' : 'plantings'} would do instead of ${less.have}.` : ''}
                  </Text>
                );
              })}
              <Text style={text.small}>{props.share === false ? 'Grow less of it, freeze or bottle more (Settings › About us), or compost it.' : 'Share it, swap it with friends, or put more by.'} Staggering plantings spreads a glut out.</Text>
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
                <View style={{ flex: 1 }}>
                  <Text style={text.body}>{nameOf(f.id)}</Text>
                  {(() => { const r = runway(f); return r ? <Text style={text.small}>Picked {monthOf(p.weeks[r.picked].start)}, lasts until about {monthOf(p.weeks[r.lasts].start)}</Text> : null; })()}
                </View>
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
                <Text style={text.body}>What you eat comes from your answers in About us: who's at home, the foods you eat, and how much. We start from what Australians eat on average and scale it for your household (the same estimate as "Your family's year").</Text>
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

/** Freezer litres to fresh kg for the pantry strip (the plant data's 0.75 kg a litre). */
const KG_PER_L = 0.75;
const STRIP_H = 40;

export function Chart({ picture, nameOf }: { picture: FamilyPicture; nameOf: (id: string) => string }) {
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const pantry = picture.foods.some(f => f.pantry);
  // Each week: eaten fresh, from the store, from the freezer or jars, spare; and what's in the pantry at the week's end.
  const bars = useMemo(() => picture.weeks.map((wk, k) => {
    const sum = (g: (f: FamilyPicture['foods'][number]) => number) => picture.foods.reduce((n, f) => n + g(f), 0);
    if (pantry) {
      return {
        fresh: sum(f => f.pantry?.fresh[k] ?? 0), store: sum(f => f.pantry?.fromStore[k] ?? 0), kept: sum(f => f.pantry?.fromPreserves[k] ?? 0),
        spare: sum(f => f.pantry?.surplus[k] ?? 0), need: wk.need, held: sum(f => (f.pantry?.inStore[k] ?? 0) + (f.pantry?.inFreezerL[k] ?? 0) * KG_PER_L),
      };
    }
    const fed = sum(f => Math.min(f.supply.typical[k], f.need[k]));
    const total = Object.values(wk.byFood).reduce((a, b) => a + b, 0);
    return { fresh: fed, store: 0, kept: 0, spare: Math.max(0, total - fed), need: wk.need, held: 0 };
  }), [picture, pantry]);
  // The axis stops at about twice the peak need, so one glut doesn't flatten the year; taller bars are cut and labelled.
  const peakNeed = Math.max(0.1, ...bars.map(b => b.need));
  const tallest = Math.max(0.1, ...bars.map(b => b.fresh + b.store + b.kept + b.spare));
  const cap = Math.min(tallest, peakNeed * 2);
  const step = niceStep(Math.max(cap, peakNeed));
  const top = Math.ceil(Math.max(cap, peakNeed) / step) * step;
  const plotW = Math.max(0, w - PAD_L - 4), plotH = H - PAD_B - PAD_T;
  const bw = plotW / bars.length;
  const y = (v: number) => PAD_T + plotH - (Math.min(v, top) / top) * plotH;
  const x = (k: number) => PAD_L + k * bw;
  const line = bars.map((b, k) => `${k ? 'L' : 'M'}${(x(k) + bw / 2).toFixed(1)},${y(b.need).toFixed(1)}`).join(' ');
  const months = picture.weeks.map((wk, k) => ({ k, m: monthOf(wk.start) })).filter((v, i, a) => i === 0 || v.m !== a[i - 1].m)
    .reduce<{ k: number; m: string }[]>((out, v) => (x(v.k) > w - 26 || (out.length && x(v.k) - x(out[out.length - 1].k) < 28) ? out : [...out, v]), []);
  // Cut bars: label the biggest in each run of cut weeks with what's above the axis.
  const over = bars.map((b, k) => ({ k, extra: b.fresh + b.store + b.kept + b.spare - top })).filter(o => o.extra > 0.05);
  // One label per run of cut weeks: its biggest, placed mid-run.
  const runs: { k: number; extra: number }[][] = [];
  for (const o of over) { const last = runs[runs.length - 1]; if (last && o.k - last[last.length - 1].k <= 1) last.push(o); else runs.push([o]); }
  const labels = runs.map(r => ({ k: r[Math.floor(r.length / 2)].k, extra: Math.max(...r.map(o => o.extra)) }));
  const heldMax = Math.max(0.1, ...bars.map(b => b.held));
  const strip = bars.map((b, k) => `${k ? 'L' : 'M'}${(x(k) + bw / 2).toFixed(1)},${(STRIP_H - 4 - (b.held / heldMax) * (STRIP_H - 10)).toFixed(1)}`).join(' ');
  const s = sel != null ? bars[sel] : null;
  const topFoods = sel != null ? Object.entries(picture.weeks[sel].byFood).sort((a, b) => b[1] - a[1]).slice(0, 3) : [];
  const fade = (k: number) => (sel == null || sel === k ? 1 : 0.55);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Key colour={T.chartFed} label={pantry ? 'Eaten fresh' : "Harvest you'll eat"} />
        {pantry && <Key colour={T.chartStore} label="From the store" />}
        {pantry && <Key colour={T.chartPreserved} label="From the freezer or jars" />}
        <Key colour={T.chartSpare} label={pantry ? 'Spare (nowhere to go)' : 'More than you eat'} />
        <Key colour={T.ink} label="What you eat of the foods on your list" line />
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel="Chart of weekly need and where the food comes from; the table below has the same figures">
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
              // Stacked from the baseline, a 2 px gap between parts; anything past the axis is cut.
              const parts: [number, string][] = [[b.fresh, T.chartFed], [b.store, T.chartStore], [b.kept, T.chartPreserved], [b.spare, T.chartSpare]];
              let base = 0;
              return (
                <React.Fragment key={k}>
                  {parts.map(([v, fill], i) => {
                    const from = base; base += v;
                    if (v <= 0 || from >= top) return null;
                    const y0 = y(from), y1 = y(Math.min(base, top));
                    const h = y0 - y1 - (i ? 2 : 0);
                    return h > 0.5 ? <Rect key={i} x={bx} y={y1} width={bW} height={h} fill={fill} opacity={fade(k)} /> : null;
                  })}
                </React.Fragment>
              );
            })}
            <Path d={line} stroke={T.ink} strokeWidth={2} fill="none" />
            {labels.map(o => (
              <SvgText key={`o${o.k}`} x={Math.min(w - 4, x(o.k) + bw / 2)} y={PAD_T + 9} fontSize={10} fontFamily={SANS} fill={T.ink2} textAnchor="middle">{`+${trim(o.extra)} kg`}</SvgText>
            ))}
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
      {pantry && w > 0 && bars.some(b => b.held > 0.05) && (
        <View style={{ gap: 2 }}>
          <Text style={text.small}>In the pantry (store, freezer and jars), up to about {weightWords(heldMax * 1000)}</Text>
          <Svg width={w} height={STRIP_H} accessibilityLabel="What's kept in the store and freezer through the year">
            <Line x1={PAD_L} x2={w} y1={STRIP_H - 4} y2={STRIP_H - 4} stroke={T.hair} strokeWidth={1} />
            <Path d={strip} stroke={T.chartStore} strokeWidth={2} fill="none" />
          </Svg>
        </View>
      )}
      <Text style={text.small}>
        {s && sel != null
          ? `Week of ${day(picture.weeks[sel].start)}: you eat about ${weightWords(s.need * 1000)}; ${pantry
            ? `fresh ${weightWords(s.fresh * 1000)}, from the store ${weightWords(s.store * 1000)}, from the freezer or jars ${weightWords(s.kept * 1000)}, spare ${weightWords(s.spare * 1000)}`
            : `the garden gives ${weightWords((s.fresh + s.spare) * 1000)}`}${topFoods.length ? ` (picked: ${topFoods.map(([id, kg]) => `${nameOf(id).toLowerCase()} ${weightWords(kg * 1000)}`).join(', ')})` : ''}.`
          : 'Tap a week for its numbers. Typical figures; the ranges are in the table below.'}
      </Text>
    </View>
  );
}

/** The year in three plain sentences under the chart. */
/**
 * Even it out (PANTRY-MODEL step 3): on a tap, a few changes to the plan ranked by weeks of the year covered, each
 * with the chart before and after, and "Do this". Worked out on demand: each idea reruns the whole year.
 */
function EvenItOut(props: { picture: FamilyPicture; nameOf: (id: string) => string; onEvenOut: () => Idea[]; onApply?: (idea: Idea) => void; onUndo?: () => void }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [done, setDone] = useState<string | null>(null);
  const work = () => {
    setBusy(true); setDone(null);
    // Let the screen show "Working it out" before the sums start.
    setTimeout(() => { setIdeas(props.onEvenOut()); setOpen(0); setBusy(false); }, 30);
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Scales size={20} color={T.green} /><Text style={text.h2} accessibilityRole="header">Even it out</Text></View>
      <Text style={text.body}>Ideas to spread your harvest over more of the year: stagger a glut, swap some of it for a crop that fills the lean months, or add one that stands in the ground until you need it.</Text>
      {done && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Text style={[text.body, { flex: 1 }]}>Done: {done}. It's in your plan on Grow.</Text>
          {props.onUndo && (
            <Pressable onPress={() => { props.onUndo!(); setDone(null); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
              <ArrowCounterClockwise size={16} color={T.green} /><Text style={[text.strong, { color: T.green }]}>Undo</Text>
            </Pressable>
          )}
        </View>
      )}
      {!ideas && <Button label={busy ? 'Working it out…' : 'Find ideas'} onPress={busy ? () => undefined : work} />}
      {ideas && !ideas.length && <Text style={text.muted}>Nothing we tried covers more of the year: there may be no room, or nothing the family eats grows in the lean months here.</Text>}
      {ideas?.map((i, k) => (
        <View key={i.title} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: T.hair }}>
          <Pressable onPress={() => setOpen(open === k ? null : k)} accessibilityRole="button" accessibilityState={{ expanded: open === k }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
            <PlantGlyph id={i.plantIds[i.plantIds.length - 1]} size={18} color={T.green} />
            <View style={{ flex: 1 }}>
              <Text style={text.strong}>{i.title}</Text>
              <Text style={text.small}>
                {i.weeks.after > i.weeks.before ? `Covers ${i.weeks.after - i.weeks.before} more ${i.weeks.after - i.weeks.before === 1 ? 'week' : 'weeks'} (${i.weeks.before} to ${i.weeks.after} of 52)` : `About ${weightWords(i.kgGained * 1000)} more eaten from the garden`}
                {i.spareCut >= 1 ? `, ${weightWords(i.spareCut * 1000)} less going spare` : ''}
              </Text>
            </View>
            {open === k ? <CaretUp size={18} color={T.ink} /> : <CaretDown size={18} color={T.ink} />}
          </Pressable>
          {open === k && (
            <>
              <Text style={text.body}>{i.detail}</Text>
              <Text style={text.small}>Now</Text>
              <Chart picture={props.picture} nameOf={props.nameOf} />
              <Text style={text.small}>With this change</Text>
              <Chart picture={i.after} nameOf={props.nameOf} />
              {props.onApply && <Button label="Do this" onPress={() => { props.onApply!(i); setDone(i.title.toLowerCase()); setIdeas(null); }} />}
            </>
          )}
        </View>
      ))}
    </Card>
  );
}

function YearWords({ picture }: { picture: FamilyPicture }) {
  const y = yearSummary(picture);
  const monthAt = (k: number) => monthOf(picture.weeks[k].start);
  const span = (r: { from: number; to: number }) => (monthAt(r.from) === monthAt(r.to) ? `in ${monthAt(r.from)}` : `${monthAt(r.from)} to ${monthAt(r.to)}`);
  return (
    <View style={{ gap: 4 }}>
      <Text style={text.body}>Covered {y.coveredWeeks} of {picture.weeks.length} weeks.</Text>
      {y.hungryGap && (y.hungryGap.to - y.hungryGap.from >= 26
        ? <Text style={text.body}>For most of the year, less than half of what you eat comes from the garden.</Text>
        : <Text style={text.body}>Your hungry gap is {span(y.hungryGap).replace(/^in /, '')}: less than half of what you eat comes from the garden then.</Text>)}
      {y.spareKg >= 1 && y.spareWeeks && <Text style={text.body}>About {weightWords(y.spareKg * 1000)} has nowhere to go{y.spareWeeks ? `, mostly ${span(y.spareWeeks)}` : ''}.</Text>}
      {y.spoiledKg >= 1 && <Text style={text.small}>About {weightWords(y.spoiledKg * 1000)} would spoil in the store or freezer before it's eaten.</Text>}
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
