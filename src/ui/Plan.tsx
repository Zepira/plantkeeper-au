import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect } from 'react-native-svg';
import { ArrowLeft, BookOpen, CalendarPlus, CaretRight, Copy, House, ListChecks, Plant as PlantIcon, CalendarBlank } from 'phosphor-react-native';
import type { Climate, Cycle, Plant } from '../domain/types';
import { Job, YEAR_W, ZONES, windows, windowWords, zoneOf } from '../domain/windows';
import { type Batch, jobsForBatches, successionOf } from '../domain/succession';
import { colourOf } from '../domain/plants';
import { Garden, usedIn } from '../domain/garden';
import { Picker } from './Picker';
import { Year } from './Year';
import { Bed } from './Bed';
import { Account } from './Account';
import { calendarLink, dateOfWeek, shortDate, todayWeek } from './util';
import { F, T, card, chip, go, goText, quiet, quietText, round, text, tileIcon } from './theme';
import { useScreenWidth } from './kit';

type Pane = 'plants' | 'plan' | 'guides';

export function Plan(props: {
  catalogue: Plant[]; climate: Climate; garden: Garden; selected: Plant[]; counts: Record<string, number>; saving: 'saved' | 'saving' | 'error' | null;
  toggle: (p: Plant) => void; setCount: (id: string, n: number) => void; choose: (ids: string[]) => void; fillBed: () => void; onBack: () => void;
  onOpen: (id: string) => void; onStart: () => void;
  /** Stagger plantings into batches so harvests spread out (succession.ts). */
  stagger: boolean; setStagger: (on: boolean) => void;
  /** Plant your beds on the garden map (when the garden has beds), and a line on how many are in so far. */
  onPlantBeds?: () => void; bedsSummary?: string;
  /** Feed my family (M6): open it, and its one-line headline. */
  onFamily?: () => void; familyLine?: string;
  /** The Shed (U4): the shopping list, and its one-line count. */
  onShed?: () => void; shedLine?: string;
  /** Tell me what I need (U4b): a garden worked out from the food you want. */
  onNeed?: () => void;
}) {
  const { climate, garden, selected, counts, onBack, saving } = props;
  // The width beside the dashboard sidebar (the whole window on a phone).
  const width = useScreenWidth();
  const wide = width >= 1000;
  const [pane, setPane] = useState<Pane>(selected.length ? 'plan' : 'plants');
  const [week, setWeek] = useState(todayWeek());
  const [guide, setGuide] = useState<null | 'care' | 'list'>(null);
  // Each plant's plantings, in batches a few weeks apart when staggering is on; the bed shows the first batch.
  const batches = useMemo(() => {
    const from = Math.floor(todayWeek());
    return Object.fromEntries(selected.map(p => [p.id, successionOf(p, climate, counts[p.id] || 1, from, props.stagger)])) as Record<string, Batch[]>;
  }, [selected, climate, counts, props.stagger]);
  const cycles = useMemo(() => Object.fromEntries(selected.map(p => [p.id, batches[p.id][0]?.cycle ?? null])) as Record<string, Cycle | null>, [selected, batches]);
  const zone = ZONES[zoneOf(climate)];
  const frost = climate.lastFrost != null ? `Last frost ${new Date(2025, 0, climate.lastFrost).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}` : 'Frost is rare';
  const where = `${climate.postcode || climate.place} · ${zone.name}`;
  const mainW = wide ? Math.min(1060, width - 420 - 64) : width - 24;
  const cardInner = mainW - 56;

  const picker = <Picker {...props} />;
  const body = guide ? (
    <GuideView kind={guide} plants={selected} counts={counts} climate={climate} cycles={cycles} onBack={() => setGuide(null)} />
  ) : !selected.length ? (
    <Empty onPlants={wide ? undefined : () => setPane('plants')} />
  ) : pane === 'guides' && !wide ? (
    <Guides onOpen={setGuide} plants={selected} counts={counts} climate={climate} garden={garden} batches={batches} />
  ) : (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: mainW >= 760 ? 'row' : 'column', gap: 16 }}>
        <View style={mainW >= 760 ? { flex: 1.25 } : undefined}><NextUp plants={selected} batches={batches} /></View>
        <View style={mainW >= 760 ? { flex: 1 } : undefined}>
          {props.onPlantBeds ? (
            <View style={[card, { padding: 22, gap: 10 }]}>
              <Text style={text.h2}>Plant your beds</Text>
              <Text style={text.muted}>{props.bedsSummary} Pick a plant and every bed shows how well it suits it. Tap a bed to put it in, or fill them all at once.</Text>
              <Pressable onPress={props.onPlantBeds} accessibilityRole="button" style={[go, { alignSelf: 'flex-start' }]}>
                <PlantIcon size={18} color={T.white} /><Text style={goText}>Open the garden map</Text>
              </Pressable>
            </View>
          ) : <GardenCard garden={garden} plants={selected} counts={counts} />}
        </View>
      </View>
      {props.onNeed && (
        <Pressable onPress={props.onNeed} accessibilityRole="button" style={[card, { padding: 22, gap: 4 }]}>
          <Text style={text.h2}>Tell me what I need</Text>
          <Text style={text.body}>Pick how much of your food to grow and where: we’ll work out the pots and beds, and build the garden.</Text>
          <Text style={[text.strong, { color: T.green }]}>Start</Text>
        </Pressable>
      )}
      {props.onShed && (
        <Pressable onPress={props.onShed} accessibilityRole="button" style={[card, { padding: 22, gap: 4 }]}>
          <Text style={text.h2}>Shed</Text>
          <Text style={text.body}>{props.shedLine ?? 'What to get for your garden: plants, pots, mix and stakes.'}</Text>
          <Text style={[text.strong, { color: T.green }]}>Open the list</Text>
        </Pressable>
      )}
      {props.onFamily && (
        <Pressable onPress={props.onFamily} accessibilityRole="button" style={[card, { padding: 22, gap: 4 }]}>
          <Text style={text.h2}>Feed my family</Text>
          <Text style={text.body}>{props.familyLine ?? 'How much of what you eat could your garden grow?'}</Text>
          <Text style={[text.strong, { color: T.green }]}>Open</Text>
        </Pressable>
      )}
      <Stagger on={props.stagger} set={props.setStagger} batches={batches} plants={selected} />
      <Year plants={selected} cycles={cycles} batches={batches} climate={climate} week={week} setWeek={setWeek} width={cardInner} />
      {!props.onPlantBeds && (
        <Bed plants={selected} counts={counts} cycles={cycles} garden={garden} week={week} width={cardInner} onFill={props.fillBed} />
      )}
      <Dates plants={selected} batches={batches} week={week} />
      {wide && <Guides onOpen={setGuide} plants={selected} counts={counts} climate={climate} garden={garden} batches={batches} />}
      <Text style={[text.small, { textAlign: 'center', marginTop: 8 }]}>
        Climate: {climate.source}, {climate.period}.{climate.demo ? ' Regional stand-in.' : ''} Plant details are drafts, not yet checked.
      </Text>
    </View>
  );

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: 8 }}>
      <Pressable onPress={onBack} style={round} accessibilityLabel="Back to the garden map"><ArrowLeft size={20} color={T.ink} /></Pressable>
      <View style={{ flex: 1 }}>
        <Text style={text.strong} numberOfLines={1}>{where}</Text>
        <Text style={text.small}>{frost}</Text>
      </View>
      <Pressable onPress={props.onStart} style={round} accessibilityRole="button" accessibilityLabel="Start here: what to plant first"><House size={20} color={T.ink} /></Pressable>
      {!wide && <Account saving={saving} compact={width < 480} />}
    </View>
  );

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: T.paper }}>
        <View style={{ width: 420, backgroundColor: T.card, borderTopRightRadius: 28, borderBottomRightRadius: 28 }}>
          {header}
          {picker}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, alignItems: 'center' }}>
          <View style={{ width: mainW }}>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16, alignItems: 'center' }}>
              {selected.length > 0 && <Pressable onPress={() => setGuide(guide ? null : 'care')} style={[quiet, { backgroundColor: T.white, minHeight: 44 }]}><BookOpen size={18} color={T.ink} /><Text style={[quietText, { fontSize: 15 }]}>Guides</Text></Pressable>}
              <View style={{ flex: 1 }} />
              <Account saving={saving} />
            </View>
            {body}
          </View>
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      {header}
      {pane === 'plants' && !guide ? <View style={{ flex: 1, backgroundColor: T.card, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>{picker}</View> : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>{body}</ScrollView>
      )}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: T.hair, backgroundColor: T.card, paddingBottom: 6 }}>
        {([['plants', `Plants${selected.length ? ` (${selected.length})` : ''}`, PlantIcon], ['plan', 'Plan', CalendarBlank], ['guides', 'Guides', BookOpen]] as const).map(([k, word, Icon]) => (
          <Pressable key={k} onPress={() => { setGuide(null); setPane(k); }} accessibilityRole="tab" accessibilityState={{ selected: pane === k }} style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Icon size={22} color={pane === k ? T.ink : T.ink2} weight={pane === k ? 'regular' : 'light'} />
            <Text style={{ fontFamily: pane === k ? F.semi : F.sans, fontSize: 13, color: pane === k ? T.ink : T.ink2 }}>{word}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Empty({ onPlants }: { onPlants?: () => void }) {
  return (
    <View style={[card, { minHeight: 420, alignItems: 'center', justifyContent: 'center', gap: 8 }]}>
      <Text style={text.serif}>Choose plants first</Text>
      <Text style={text.muted}>Pick your own plants, or start with a set.</Text>
      {onPlants && <Pressable onPress={onPlants} style={[go, { marginTop: 12 }]}><Text style={goText}>Go to plants</Text></Pressable>}
    </View>
  );
}

const upcoming = (plants: Plant[], batches: Record<string, Batch[]>, from: number) => {
  const all = jobsForBatches(plants, batches);
  return all.filter(j => j.week >= from - 0.5).concat(all.filter(j => j.week < from - 0.5).map(j => ({ ...j, week: j.week + YEAR_W })));
};

function NextUp({ plants, batches }: { plants: Plant[]; batches: Record<string, Batch[]> }) {
  const now = todayWeek(), job = upcoming(plants, batches, now)[0];
  if (!job) return <View style={card}><Text style={text.label}>What to do next</Text><Text style={[text.body, { marginTop: 10 }]}>None of these plants suit your climate.</Text></View>;
  const day = dateOfWeek(job.week), n = Math.round(job.week - now);
  return (
    <View style={[card, { flexGrow: 1 }]}>
      <Text style={text.label}>What to do next</Text>
      <Text style={[text.date, { marginTop: 10 }]}>{shortDate(day)}</Text>
      <Text style={{ fontFamily: F.medium, fontSize: 20, color: T.ink, marginTop: 6 }}>{job.text}</Text>
      <Text style={[text.muted, { marginTop: 2 }]}>{n <= 0 ? 'This week' : `In ${n} week${n === 1 ? '' : 's'}`}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
        <Pressable onPress={() => Linking.openURL(calendarLink(job.text, day))} style={[go, { height: 56, paddingHorizontal: 24 }]}>
          <CalendarPlus size={20} color={T.white} /><Text style={[goText, { fontSize: 17 }]}>Add to calendar</Text>
        </Pressable>
      </View>
    </View>
  );
}

function GardenCard({ garden, plants, counts }: { garden: Garden; plants: Plant[]; counts: Record<string, number> }) {
  const used = usedIn(garden, plants, counts), over = used > garden.capacity;
  const name = garden.kind === 'bed' ? 'Raised bed' : garden.kind === 'plot' ? 'Garden plot' : garden.kind === 'pots' ? 'Pots' : 'Windowsill';
  const size = garden.label.split(', ').slice(1).join(', ');
  const unit = garden.unit === 'squares' ? 'squares' : garden.unit;
  return (
    <View style={[card, { flexGrow: 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={tileIcon}><KindIcon kind={garden.kind} /></View>
        <View><Text style={{ fontFamily: F.semi, fontSize: 20, color: T.ink }}>{name}</Text><Text style={text.muted}>{size}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 22 }}>
        <Text style={text.label}>Space used</Text>
        <Text style={[text.strong, over && { color: T.red }]}>{used} of {garden.capacity} {unit}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, height: 16, borderRadius: 8, overflow: 'hidden', backgroundColor: T.tile, marginTop: 8 }}>
        {plants.map(p => <View key={p.id} style={{ flex: garden.costOf(p) * (counts[p.id] || 1), backgroundColor: colourOf(p) }} />)}
        {garden.capacity - used > 0 && <View style={{ flex: garden.capacity - used }} />}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {plants.map(p => (
          <View key={p.id} style={chip}>
            <View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: colourOf(p) }} />
            <Text style={{ fontFamily: F.medium, fontSize: 15, color: T.ink }}>{p.name}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 15, color: T.ink2 }}>{counts[p.id] || 1}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function KindIcon({ kind }: { kind: Garden['kind'] }) {
  const s = { stroke: T.green, strokeWidth: 1.6, fill: 'none' };
  return (
    <Svg width={30} height={30} viewBox="0 0 28 28">
      {kind === 'bed' && <G><Rect x={3} y={8} width={22} height={12} rx={1.5} {...s} /><Line x1={3} y1={12} x2={25} y2={12} {...s} /><Line x1={3} y1={16} x2={25} y2={16} {...s} /></G>}
      {kind === 'plot' && <G><Rect x={3} y={4} width={22} height={20} rx={1.5} {...s} /><Line x1={3} y1={14} x2={25} y2={14} {...s} /><Line x1={14} y1={4} x2={14} y2={24} {...s} /></G>}
      {kind === 'pots' && <G><Circle cx={9.5} cy={12.5} r={6} {...s} /><Circle cx={21} cy={18.5} r={4} {...s} /></G>}
      {kind === 'sill' && <G><Rect x={2} y={10.5} width={24} height={7} rx={1.5} {...s} /></G>}
    </Svg>
  );
}

function Dates({ plants, batches, week }: { plants: Plant[]; batches: Record<string, Batch[]>; week: number }) {
  const list = upcoming(plants, batches, week).slice(1, 7);
  if (!list.length) return null;
  return (
    <View style={card}>
      <Text style={text.serif}>{Math.abs(week - todayWeek()) > 0.5 ? `After ${shortDate(dateOfWeek(week))}` : 'After that'}</Text>
      <View style={{ marginTop: 10 }}>
        {list.map((job: Job, i) => {
          const day = dateOfWeek(job.week);
          return (
            <View key={job.text + i} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, borderTopWidth: i ? 1 : 0, borderColor: T.hair, gap: 14 }}>
              <Text style={[text.strong, { fontSize: 16, width: 68 }]}>{shortDate(day)}</Text>
              <Text style={[text.body, { flex: 1, fontSize: 16, color: T.ink2 }]}>{job.text}</Text>
              <Pressable onPress={() => Linking.openURL(calendarLink(job.text, day))} style={{ padding: 10 }} accessibilityLabel={`Add "${job.text}" to Google Calendar`}>
                <CalendarPlus size={22} color={T.ink2} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- Guides and lists ---------- */
function planText(plants: Plant[], counts: Record<string, number>, climate: Climate, garden: Garden, batches: Record<string, Batch[]>) {
  const lines = [`PlantKeeper plan: ${garden.label}, ${climate.postcode || climate.place} (${ZONES[zoneOf(climate)].name})`, ''];
  jobsForBatches(plants, batches).forEach(j => lines.push(`${shortDate(dateOfWeek(j.week))}  ${j.text}`));
  lines.push('', 'Plants:');
  plants.forEach(p => lines.push(`- ${p.name} × ${counts[p.id] || 1}: plant ${windowWords(windows(p, climate)).toLowerCase()}`));
  return lines.join('\n');
}

function Guides({ onOpen, ...rest }: { onOpen: (k: 'care' | 'list') => void; plants: Plant[]; counts: Record<string, number>; climate: Climate; garden: Garden; batches: Record<string, Batch[]> }) {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await (globalThis.navigator as any)?.clipboard?.writeText(planText(rest.plants, rest.counts, rest.climate, rest.garden, rest.batches)); setCopied('Copied'); }
    catch { setCopied('Copying is blocked in this browser'); }
    setTimeout(() => setCopied(''), 2400);
  };
  const tile = { flex: 1, minWidth: 220, minHeight: 72, paddingHorizontal: 20, borderRadius: 22, backgroundColor: T.card, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14 };
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[text.serif, { marginBottom: 12, marginLeft: 4 }]}>Guides and lists</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Pressable style={tile} onPress={() => onOpen('care')}><BookOpen size={26} color={T.ink} weight="light" /><Text style={[text.row, { flex: 1, fontFamily: F.semi }]}>Care guide</Text><CaretRight size={16} color={T.ink2} /></Pressable>
        <Pressable style={tile} onPress={() => onOpen('list')}><ListChecks size={26} color={T.ink} weight="light" /><Text style={[text.row, { flex: 1, fontFamily: F.semi }]}>Shopping list</Text><CaretRight size={16} color={T.ink2} /></Pressable>
        {Platform.OS === 'web' && <Pressable style={tile} onPress={copy}><Copy size={26} color={T.ink} weight="light" /><Text style={[text.row, { flex: 1, fontFamily: F.semi }]}>{copied || 'Copy the plan as text'}</Text></Pressable>}
      </View>
    </View>
  );
}

function GuideView({ kind, plants, counts, climate, cycles, onBack }: { kind: 'care' | 'list'; plants: Plant[]; counts: Record<string, number>; climate: Climate; cycles: Record<string, Cycle | null>; onBack: () => void }) {
  return (
    <View style={[card, { gap: 16 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={onBack} style={round} accessibilityLabel="Back to the plan"><ArrowLeft size={20} color={T.ink} /></Pressable>
        <Text style={text.serif}>{kind === 'care' ? 'Care guide' : 'Shopping list'}</Text>
      </View>
      {kind === 'list' ? (
        <View>
          {plants.map(p => {
            const c = cycles[p.id], n = counts[p.id] || 1;
            const what = p.start === 'sow' ? 'Seed packet' : p.start === 'seedling' ? `${n} seedling${n === 1 ? '' : 's'} (or seed to raise in punnets)` : `Seed packet or ${n} seedling${n === 1 ? '' : 's'}`;
            return (
              <View key={p.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderColor: T.hair }}>
                <View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: colourOf(p), marginTop: 6 }} />
                <Text style={[text.strong, { width: 130 }]}>{p.name}</Text>
                <Text style={[text.body, { flex: 1 }]}>{what}{c ? `, needed by ${shortDate(dateOfWeek(c.punnets ?? c.out))}` : ''}</Text>
              </View>
            );
          })}
          <Text style={[text.small, { marginTop: 8 }]}>Plus compost, mulch and stakes for tall plants{plants.some(p => p.start !== 'sow') ? ', seed-raising mix and punnets' : ''}.</Text>
        </View>
      ) : (
        plants.map(p => (
          <View key={p.id} style={{ gap: 6, paddingTop: 14, borderTopWidth: 1, borderColor: T.hair }}>
            <Text style={[text.row, { fontFamily: F.semi }]}>{p.name}  <Text style={{ fontFamily: F.serifItalic, color: T.ink2, fontSize: 16 }}>{p.latin}</Text></Text>
            <Text style={text.muted}>Plant {windowWords(windows(p, climate)).toLowerCase()} · {p.days} days to first harvest · {p.squares} × 30 cm squares each</Text>
            {p.care.map((tip, i) => <Text key={i} style={text.body}>•  {tip}</Text>)}
          </View>
        ))
      )}
    </View>
  );
}

/** Succession planting: spread harvests out by planting in batches, or plant everything at once. */
function Stagger({ on, set, batches, plants }: { on: boolean; set: (on: boolean) => void; batches: Record<string, Batch[]>; plants: Plant[] }) {
  const staggered = plants.filter(p => (batches[p.id]?.length ?? 0) > 1);
  return (
    <View style={[card, { gap: 10, paddingVertical: 20 }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <Text style={[text.h2, { flex: 1, minWidth: 200 }]}>Harvests</Text>
        {([[true, 'Spread out'], [false, 'All at once']] as const).map(([v, word]) => (
          <Pressable key={word} onPress={() => set(v)} accessibilityRole="radio" accessibilityState={{ selected: on === v }}
            style={[chip, { height: 40, paddingHorizontal: 16 }, on === v && { backgroundColor: T.green }]}>
            <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: on === v ? T.white : T.ink }}>{word}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={text.muted}>
        {on
          ? staggered.length
            ? `Plantings go in a few weeks apart so you're not swamped: ${staggered.map(p => `${p.name.toLowerCase()} in ${batches[p.id].length} batches`).join(', ')}.`
            : 'With more than one planting of a crop, they go in a few weeks apart so the harvest spreads out. Add plantings with + to see it.'
          : 'Everything of a crop goes in together, so it all comes ready together.'}
      </Text>
    </View>
  );
}
