import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { BookOpen, Bug, Check, Prohibit, Warning } from 'phosphor-react-native';

import { allSourceIds, toEnginePlant } from '../domain/catalogue';
import { dayLengthAdvice } from '../domain/dayLength';
import type { Issue } from '../domain/checks';
import type { CareKind, Evidence, PlantRecord, When } from '../domain/schema';
import type { Climate } from '../domain/types';
import { windowWords, windows } from '../domain/windows';
import { PlantTile } from './icons';
import { Card, Page, Unverified } from './kit';
import { T, text } from './theme';

/*
 * A plant's full record (D1 step 14): when to plant here, how to start it, care tasks, harvest, permaculture roles,
 * neighbours with how good the evidence is, the kitchen, safety, and where every value came from. Drafts carry an
 * "Unverified data" label. In Learn (M4) it's the crop guide: common mistakes, and each care job links to its how-to.
 */

export interface SourceInfo { id: string; title: string; publisher?: string; url?: string; licence?: string }

const EVIDENCE: Record<Evidence, string> = {
  research: 'Backed by research', practical: 'Practical reason', traditional: 'Garden lore (not proven)',
};
const STAGE: Record<string, string> = {
  sowing: 'sowing', transplant: 'planting out', planting: 'planting', flowering: 'flowering starts', 'first pick': 'the first pick', 'last pick': 'the last pick',
};
const SPAN: Record<string, string> = { growing: 'while it grows', picking: 'while you\'re picking', 'whole life': 'all year', flowering: 'while it flowers' };
const EVENT: Record<string, string> = {
  dormant: 'when it goes dormant', 'before first frost': 'before the first frost', 'after last frost': 'after the last frost',
  'hottest weeks': 'in the hottest weeks', 'coolest weeks': 'in the coolest weeks', 'before the wet': 'before the wet season',
};

/** Plain words for a care rule's timing, e.g. "2 weeks after planting out", "late winter where you live". */
export function whenWords(w: When): string {
  const from = (y?: number) => (y && y > 1 ? `, from year ${y}` : '');
  if ('after' in w) return w.weeks ? `${w.weeks} week${w.weeks === 1 ? '' : 's'} after ${STAGE[w.after]}` : `at ${STAGE[w.after]}`;
  if ('every' in w) return `every ${w.every === 1 ? '' : `${w.every} `}${w.every === 1 ? w.unit.replace(/s$/, '') : w.unit} ${SPAN[w.during]}`;
  if ('everyYears' in w) return `every ${w.everyYears === 1 ? 'year' : `${w.everyYears} years`}${w.season ? ` in ${w.season}` : ''}${from(w.fromYear)}`;
  if ('season' in w) return `${w.part ? `${w.part} ` : ''}${w.season} where you live${from(w.fromYear)}`;
  if ('flowers' in w) return `${w.weeks ? `${w.weeks} week${w.weeks === 1 ? '' : 's'} after ` : 'when '}it ${w.flowers === 'start' ? 'starts' : 'finishes'} flowering${from(w.fromYear)}`;
  return `${EVENT[w.climate]}${from(w.fromYear)}`;
}

export function PlantDetail(props: { record: PlantRecord; climate: Climate | null; sources: SourceInfo[]; issues: Issue[]; onBack: () => void; own?: boolean; nameOf?: (id: string) => string | undefined;
  howTo?: (kind: CareKind) => { key: string; title: string } | undefined; onHowTo?: (key: string) => void }) {
  const r = props.record;
  const engine = toEnginePlant(r);
  const runs = props.climate ? windows(engine, props.climate) : [];
  const ids = allSourceIds(r);
  const srcs = ids.map(id => props.sources.find(s => s.id === id) ?? { id, title: id });
  const neighbours = [...r.neighbours.companions.map(n => ({ ...n, good: true })), ...r.neighbours.apart.map(n => ({ ...n, good: false }))];
  return (
    <Page title={r.identity.names.au} onBack={props.onBack} backLabel="Back">
      <Card>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <PlantTile plant={engine} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={text.serif}>{r.identity.names.au}</Text>
            <Text style={text.small}>{r.identity.latin} · {r.identity.family}{r.identity.names.aliases.length ? ` · also ${r.identity.names.aliases.join(', ')}` : ''}</Text>
            {props.own ? <Text style={[text.small, { color: T.green }]}>Your plant</Text> : null}
            {!r.provenance.verified && <Unverified note="a draft, not yet checked by a person" />}
          </View>
        </View>
        <Text style={text.body}><Text style={text.strong}>Plant here: </Text>{props.climate ? (runs.length ? windowWords(runs) : 'not suited to your climate by our rules') : 'add your postcode to see'}.</Text>
        {props.climate && dayLengthAdvice(r, props.climate.lat) && (
          <Text style={text.body}><Text style={text.strong}>Which variety: </Text>{dayLengthAdvice(r, props.climate.lat)}</Text>
        )}
        <Text style={text.body}><Text style={text.strong}>Life: </Text>{r.life.cycle}{r.life.cycle === 'perennial' ? `, ${r.life.lifespanYears[0]}–${r.life.lifespanYears[1]} years` : ''}{r.life.firstPickYear > 1 ? `; first harvest in year ${r.life.firstPickYear}` : ''}.</Text>
        <Text style={text.body}><Text style={text.strong}>For beginners: </Text>{r.beginner.score}/5. {r.beginner.reason}</Text>
        <Text style={text.body}><Text style={text.strong}>First year: </Text>{r.beginner.firstYear}</Text>
      </Card>

      {r.beginner.mistakes.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Common mistakes</Text>
          {r.beginner.mistakes.map((m, k) => (
            <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
              <Warning size={18} color={T.ink2} />
              <Text style={[text.body, { flex: 1 }]}>{m}</Text>
            </View>
          ))}
        </Card>
      )}

      {!!r.problems?.length && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Pests and problems</Text>
          {r.problems.map((p, k) => (
            <View key={k} style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Bug size={18} color={T.ink2} />
                <Text style={[text.strong, { flex: 1 }]}>{p.name}<Text style={text.small}>  {p.kind}</Text></Text>
              </View>
              <Text style={text.body}><Text style={text.strong}>Signs: </Text>{p.signs}</Text>
              <Text style={text.body}><Text style={text.strong}>What to do: </Text>{p.fix}</Text>
              {!!p.prevent && <Text style={text.body}><Text style={text.strong}>Prevent it: </Text>{p.prevent}</Text>}
            </View>
          ))}
          {!r.provenance.verified && <Unverified note="drafted from cited sources, not yet checked by a person" />}
        </Card>
      )}

      {props.issues.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">For you</Text>
          {props.issues.map((i, k) => (
            <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
              <Warning size={18} color={i.severity === 'tip' ? T.ink2 : T.red} />
              <Text style={[text.body, { flex: 1 }]}><Text style={text.strong}>{i.reason} </Text>{i.fix}</Text>
            </View>
          ))}
        </Card>
      )}

      <Card>
        <Text style={text.h2} accessibilityRole="header">Starting it</Text>
        {r.start.methods.map(m => (
          <Text key={m.method} style={[text.body, !m.ok && { color: T.ink2 }]}>
            <Text style={text.strong}>{m.method[0].toUpperCase() + m.method.slice(1)}{m.method === r.start.beginnerMethod ? ' (best for beginners)' : ''}: </Text>
            {m.ok ? (m.beginnerFriendly ? 'easy' : 'takes some skill') : 'not recommended'}
            {m.sowDepthMm != null ? `; sow ${m.sowDepthMm} mm deep` : ''}{m.germDays ? `; up in ${m.germDays[0]}–${m.germDays[1]} days` : ''}{m.needs.length ? `; needs ${m.needs.join(', ')}` : ''}.{m.notes ? ` ${m.notes}` : ''}
          </Text>
        ))}
        <Text style={text.body}><Text style={text.strong}>Space: </Text>{r.space.spacingCm.inRow} cm apart, rows {r.space.spacingCm.betweenRows} cm; grows {r.space.heightCm[0]}–{r.space.heightCm[1]} cm tall{r.space.climbs ? ', needs support' : ''}. {r.space.pot ? `In a pot: at least ${r.space.pot.minDiameterCm} cm across and ${r.space.pot.minDepthCm} cm deep.` : 'Not for pots.'}</Text>
        <Text style={text.body}><Text style={text.strong}>Site: </Text>{r.site.sun === 'full' ? 'full sun' : r.site.sun === 'part' ? 'part shade' : 'copes with shade'} ({r.site.sunHoursMin}+ hours), {r.site.water} water, soil pH {r.site.ph[0]}–{r.site.ph[1]}, frost {r.site.frost}.</Text>
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">Care</Text>
        {r.care.map((c, k) => (
          <View key={k} style={{ gap: 2 }}>
            <Text style={text.strong}>{c.kind[0].toUpperCase() + c.kind.slice(1)}: {whenWords(c.when)}{c.optional ? ' (optional)' : ''}{c.potsOnly ? ' (in pots)' : ''}</Text>
            <Text style={text.body}>{c.howTo} <Text style={{ color: T.ink2 }}>{c.why}</Text></Text>
            <HowLink how={props.howTo?.(c.kind)} onHow={props.onHowTo} />
          </View>
        ))}
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">Harvest</Text>
        <Text style={text.body}><Text style={text.strong}>When: </Text>about {r.harvest.daysToFirstPick} days, then {r.harvest.pickWeeks} weeks of picking ({r.harvest.pick}). {r.harvest.signs}</Text>
        <Text style={text.body}><Text style={text.strong}>How: </Text>{r.harvest.how}</Text>
        <Text style={text.body}><Text style={text.strong}>Keeping: </Text>{r.harvest.storage} Keeps {r.harvest.keepsDays[0]}–{r.harvest.keepsDays[1]} days.</Text>
        <Text style={text.body}><Text style={text.strong}>In the kitchen: </Text>{r.kitchen.uses}{r.kitchen.kids.snackable ? ' Kids can snack on it.' : ''}</Text>
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">In the garden</Text>
        <Text style={text.body}><Text style={text.strong}>Layer: </Text>{r.permaculture.layer}. <Text style={text.strong}>Zone: </Text>{['by the kitchen', 'by the back door', 'further out'][r.permaculture.zone]}.</Text>
        {r.permaculture.functions.length > 0 && <Text style={text.body}><Text style={text.strong}>Roles: </Text>{r.permaculture.functions.join(', ')}{r.permaculture.chopAndDrop ? ', chop-and-drop mulch' : ''}.</Text>}
        {neighbours.map(n => (
          <View key={`${n.id}${n.good}`} style={{ flexDirection: 'row', gap: 8 }}>
            {n.good ? <Check size={18} color={T.green} /> : <Prohibit size={18} color={T.red} />}
            <Text style={[text.body, { flex: 1 }]}>
              <Text style={text.strong}>{n.good ? 'Good next to' : 'Keep apart from'} {(props.nameOf?.(n.id) ?? n.id.replace(/-/g, ' ')).toLowerCase()}. </Text>{n.why}{' '}
              <Text style={[text.small, { color: n.evidence === 'research' ? T.green : T.ink2 }]}>({EVIDENCE[n.evidence]})</Text>
            </Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">Safety</Text>
        <Text style={text.body}>{r.safety.toxicParts.length ? `Not to eat: ${r.safety.toxicParts.join(', ')}.` : 'No parts known to be harmful.'}{r.safety.children ? ` ${r.safety.children}` : ''}</Text>
        <Text style={text.body}>Pets: dogs {r.safety.pets.dogs}, cats {r.safety.pets.cats}, horses {r.safety.pets.horses}, chickens {r.safety.pets.chickens}.</Text>
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">Where this comes from</Text>
        {!r.provenance.verified && <Text style={text.small}>Drafted from these sources and not yet checked by a person. Values are in our own words.</Text>}
        {srcs.map(s => (
          <Text key={s.id} style={text.small}>
            • {'url' in s && s.url ? <Text style={{ color: T.green, textDecorationLine: 'underline' }} accessibilityRole="link" onPress={() => Linking.openURL(s.url!)}>{s.title}</Text> : s.title}
            {'publisher' in s && s.publisher ? `, ${s.publisher}` : ''}
          </Text>
        ))}
        {!srcs.length && <Text style={text.small}>No sources yet.</Text>}
      </Card>
    </Page>
  );
}

function HowLink({ how, onHow }: { how?: { key: string; title: string }; onHow?: (key: string) => void }) {
  if (!how || !onHow) return null;
  return (
    <Pressable onPress={() => onHow(how.key)} accessibilityRole="link" accessibilityLabel={`How to: ${how.title}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 32 }}>
      <BookOpen size={14} color={T.green} />
      <Text style={[text.small, { color: T.green, textDecorationLine: 'underline' }]}>How to: {how.title.toLowerCase()}</Text>
    </Pressable>
  );
}
