import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { Climate, Cycle, Plant } from '../domain/types';
import { Job, YEAR_W, ZONES, cycleOf, jobsFor, windows, windowWords, zoneOf } from '../domain/windows';
import { COLOUR } from '../domain/plants';
import { Garden, usedIn } from '../domain/garden';
import { Picker } from './Picker';
import { Year } from './Year';
import { Bed } from './Bed';
import { calendarLink, dateOfWeek, shortDate, todayWeek } from './util';
import { SANS, T, card, go, goText, quiet, quietText, round, text } from './theme';

type Pane = 'plants' | 'plan' | 'guides';

export function Plan(props: {
  climate: Climate; garden: Garden; selected: Plant[]; counts: Record<string, number>;
  toggle: (p: Plant) => void; setCount: (id: string, n: number) => void; choose: (ids: string[]) => void; fillBed: () => void; onBack: () => void;
}) {
  const { climate, garden, selected, counts, onBack } = props;
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [pane, setPane] = useState<Pane>(selected.length ? 'plan' : 'plants');
  const [week, setWeek] = useState(todayWeek());
  const [guide, setGuide] = useState<null | 'care' | 'list'>(null);
  const cycles = useMemo(() => { const from = Math.floor(todayWeek()); return Object.fromEntries(selected.map(p => [p.id, cycleOf(p, climate, from)])) as Record<string, Cycle | null>; }, [selected, climate]);
  const zone = ZONES[zoneOf(climate)];
  const where = `${climate.postcode ? `${climate.postcode} ${climate.state}` : climate.place} · ${zone.name}`;
  const used = usedIn(garden, selected, counts);
  const mainW = wide ? Math.min(900, width - 380 - 48) : width - 24;

  const picker = <Picker {...props} />;
  const body = guide ? (
    <GuideView kind={guide} plants={selected} counts={counts} climate={climate} garden={garden} cycles={cycles} onBack={() => setGuide(null)} />
  ) : !selected.length ? (
    <Empty onPlants={wide ? undefined : () => setPane('plants')} />
  ) : pane === 'guides' && !wide ? (
    <Guides onOpen={setGuide} plants={selected} counts={counts} climate={climate} garden={garden} cycles={cycles} />
  ) : (
    <View style={{ gap: 12 }}>
      <NextUp plants={selected} cycles={cycles} />
      <Summary garden={garden} plants={selected} used={used} />
      <Year plants={selected} cycles={cycles} climate={climate} week={week} setWeek={setWeek} width={mainW - 36} />
      <Bed plants={selected} counts={counts} cycles={cycles} garden={garden} week={week} width={mainW - 40} onFill={props.fillBed} />
      <Dates plants={selected} cycles={cycles} week={week} />
      {wide && <Guides onOpen={setGuide} plants={selected} counts={counts} climate={climate} garden={garden} cycles={cycles} />}
      <Text style={[text.small, { textAlign: 'center', marginTop: 8 }]}>
        Climate: {climate.source}, {climate.period}.{climate.demo ? ' Stand-in until the postcode data is built.' : ''} Plant details are a draft and not yet checked.
      </Text>
    </View>
  );

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: T.paper }}>
        <View style={{ width: 380, backgroundColor: T.card, borderRightWidth: 1, borderColor: T.hair }}>
          <Header where={where} onBack={onBack} />
          {picker}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, alignItems: 'center' }}>
          <View style={{ width: mainW }}>{body}</View>
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <Header where={where} onBack={onBack} sub={pane !== 'plants' ? `${used} of ${garden.capacity} ${garden.unit} planted` : undefined} />
      {pane === 'plants' && !guide ? <View style={{ flex: 1, backgroundColor: T.card }}>{picker}</View> : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>{body}</ScrollView>
      )}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: T.hair, backgroundColor: T.card, paddingBottom: 6 }}>
        {(['plants', 'plan', 'guides'] as Pane[]).map(k => (
          <Pressable key={k} onPress={() => { setGuide(null); setPane(k); }} accessibilityRole="tab" accessibilityState={{ selected: pane === k }} style={{ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[text.body, { fontWeight: pane === k ? '600' : '400', color: pane === k ? T.ink : T.ink2 }]}>
              {k === 'plants' ? `Plants${selected.length ? ` (${selected.length})` : ''}` : k === 'plan' ? 'Plan' : 'Guides'}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Header({ where, onBack, sub }: { where: string; onBack: () => void; sub?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
      <Pressable onPress={onBack} style={round} accessibilityLabel="Back to place and size"><Text style={quietText}>←</Text></Pressable>
      <View style={{ flex: 1 }}>
        <Text style={[text.body, { fontWeight: '600' }]} numberOfLines={1}>{where}</Text>
        {sub && <Text style={text.small}>{sub}</Text>}
      </View>
    </View>
  );
}

function Empty({ onPlants }: { onPlants?: () => void }) {
  return (
    <View style={{ minHeight: 400, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Text style={[text.h2, { fontSize: 22 }]}>Choose plants first</Text>
      <Text style={text.muted}>Your dates, your year and your bed appear here.</Text>
      {onPlants && <Pressable onPress={onPlants} style={[go, { marginTop: 8 }]}><Text style={goText}>Go to plants</Text></Pressable>}
    </View>
  );
}

const upcoming = (plants: Plant[], cycles: Record<string, Cycle | null>, from: number) => {
  const all = jobsFor(plants, cycles);
  return all.filter(j => j.week >= from - 0.5).concat(all.filter(j => j.week < from - 0.5).map(j => ({ ...j, week: j.week + YEAR_W })));
};

function NextUp({ plants, cycles }: { plants: Plant[]; cycles: Record<string, Cycle | null> }) {
  const now = todayWeek(), job = upcoming(plants, cycles, now)[0];
  if (!job) return null;
  const day = dateOfWeek(job.week), n = Math.round(job.week - now);
  return (
    <View style={card}>
      <Text style={[text.muted, { fontWeight: '600' }]}>What to do next</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20, marginTop: 6 }}>
        <Text style={text.big}>{shortDate(day)}</Text>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={[text.h2, { fontSize: 20 }]}>{job.text}</Text>
          <Text style={text.muted}>{n <= 0 ? 'This week' : `In ${n} week${n === 1 ? '' : 's'}`}</Text>
        </View>
        <Pressable onPress={() => Linking.openURL(calendarLink(job.text, day))} style={[go, { minHeight: 48 }]}><Text style={goText}>Add to calendar</Text></Pressable>
      </View>
    </View>
  );
}

function Summary({ garden, plants, used }: { garden: Garden; plants: Plant[]; used: number }) {
  const over = used > garden.capacity;
  return (
    <View style={card}>
      <Text style={[text.body, { fontWeight: '600' }]}>{garden.label}</Text>
      <Text style={[text.small, over && { color: T.red }]}>{used} of {garden.capacity} {garden.unit} used{over ? `, over by ${used - garden.capacity}` : ''}</Text>
      <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: T.fill, marginTop: 10 }}>
        {plants.map(p => <View key={p.id} style={{ flex: garden.costOf(p), backgroundColor: COLOUR[p.id], marginRight: 2 }} />)}
        <View style={{ flex: Math.max(0, garden.capacity - used) }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {plants.map(p => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: T.paper }}>
            <View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: COLOUR[p.id] }} />
            <Text style={text.small}>{p.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Dates({ plants, cycles, week }: { plants: Plant[]; cycles: Record<string, Cycle | null>; week: number }) {
  const list = upcoming(plants, cycles, week).slice(1, 7);
  if (!list.length) return null;
  return (
    <View style={card}>
      <Text style={text.h2}>{Math.abs(week - todayWeek()) > 0.5 ? `After ${shortDate(dateOfWeek(week))}` : 'After that'}</Text>
      {list.map((job: Job, i) => {
        const day = dateOfWeek(job.week);
        return (
          <View key={job.text + i} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderTopWidth: i ? 1 : 0, borderColor: T.hair, gap: 10 }}>
            <Text style={[text.body, { fontWeight: '600', width: 64 }]}>{shortDate(day)}</Text>
            <View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: COLOUR[job.plant] }} />
            <Text style={[text.body, { flex: 1 }]}>{job.text}</Text>
            <Pressable onPress={() => Linking.openURL(calendarLink(job.text, day))} style={[round, { width: 40, height: 40 }]} accessibilityLabel={`Add "${job.text}" to Google Calendar`}><Text style={quietText}>+</Text></Pressable>
          </View>
        );
      })}
    </View>
  );
}

/* ---------- Guides and lists ---------- */
function planText(plants: Plant[], counts: Record<string, number>, climate: Climate, garden: Garden, cycles: Record<string, Cycle | null>) {
  const lines = [`PlantKeeper plan: ${garden.label}, ${climate.postcode || climate.place} (${ZONES[zoneOf(climate)].name})`, ''];
  jobsFor(plants, cycles).forEach(j => lines.push(`${shortDate(dateOfWeek(j.week))}  ${j.text}`));
  lines.push('', 'Plants:');
  plants.forEach(p => lines.push(`- ${p.name} × ${counts[p.id] || 1}: plant ${windowWords(windows(p, climate)).toLowerCase()}`));
  return lines.join('\n');
}

function Guides({ onOpen, ...rest }: { onOpen: (k: 'care' | 'list') => void; plants: Plant[]; counts: Record<string, number>; climate: Climate; garden: Garden; cycles: Record<string, Cycle | null> }) {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await (globalThis.navigator as any)?.clipboard?.writeText(planText(rest.plants, rest.counts, rest.climate, rest.garden, rest.cycles)); setCopied('Copied'); }
    catch { setCopied('Copying is blocked in this browser'); }
    setTimeout(() => setCopied(''), 2400);
  };
  const tile = { flex: 1, minWidth: 180, minHeight: 64, padding: 16, borderRadius: 20, backgroundColor: T.card, justifyContent: 'center' as const };
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[text.h2, { marginBottom: 8, marginLeft: 4 }]}>Guides and lists</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Pressable style={tile} onPress={() => onOpen('care')}><Text style={[text.body, { fontWeight: '600', fontSize: 17 }]}>Care guide  ›</Text></Pressable>
        <Pressable style={tile} onPress={() => onOpen('list')}><Text style={[text.body, { fontWeight: '600', fontSize: 17 }]}>Shopping list  ›</Text></Pressable>
        {Platform.OS === 'web' && <Pressable style={tile} onPress={copy}><Text style={[text.body, { fontWeight: '600', fontSize: 17 }]}>{copied || 'Copy the plan as text'}</Text></Pressable>}
      </View>
    </View>
  );
}

function GuideView({ kind, plants, counts, climate, cycles, onBack }: { kind: 'care' | 'list'; plants: Plant[]; counts: Record<string, number>; climate: Climate; garden: Garden; cycles: Record<string, Cycle | null>; onBack: () => void }) {
  return (
    <View style={[card, { gap: 14 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={onBack} style={round} accessibilityLabel="Back to the plan"><Text style={quietText}>←</Text></Pressable>
        <Text style={text.h2}>{kind === 'care' ? 'Care guide' : 'Shopping list'}</Text>
      </View>
      {kind === 'list' ? (
        <View style={{ gap: 6 }}>
          {plants.map(p => {
            const c = cycles[p.id], n = counts[p.id] || 1;
            const what = p.start === 'sow' ? 'Seed packet' : p.start === 'seedling' ? `${n} seedling${n === 1 ? '' : 's'} (or seed to raise in punnets)` : `Seed packet or ${n} seedling${n === 1 ? '' : 's'}`;
            return (
              <View key={p.id} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: T.hair }}>
                <Text style={[text.body, { fontWeight: '600', width: 130 }]}>{p.name}</Text>
                <Text style={[text.body, { flex: 1 }]}>{what}{c ? `, needed by ${shortDate(dateOfWeek(c.punnets ?? c.out))}` : ''}</Text>
              </View>
            );
          })}
          <Text style={text.small}>Plus: compost, mulch, stakes for tall plants{plants.some(p => p.start !== 'sow') ? ', seed-raising mix and punnets' : ''}.</Text>
        </View>
      ) : (
        plants.map(p => (
          <View key={p.id} style={{ gap: 4, paddingTop: 10, borderTopWidth: 1, borderColor: T.hair }}>
            <Text style={[text.body, { fontWeight: '600', fontSize: 17 }]}>{p.name} <Text style={[text.muted, { fontStyle: 'italic' }]}>{p.latin}</Text></Text>
            <Text style={text.muted}>Plant {windowWords(windows(p, climate)).toLowerCase()} · {p.days} days to first pick · {p.squares} × 30 cm squares each</Text>
            {p.care.map((tip, i) => <Text key={i} style={text.body}>• {tip}</Text>)}
          </View>
        ))
      )}
    </View>
  );
}
