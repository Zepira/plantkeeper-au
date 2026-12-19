import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Warning } from 'phosphor-react-native';

import type { CareTask, GlanceAnswer } from '../domain/care';
import type { CatalogueRecord } from '../domain/schema';
import { Button, Card, Label, Page, Unverified } from './kit';
import { kindWord } from './MyGarden';
import { F, T, text } from './theme';

/*
 * A plant's care page (ADR 0017, G5): it opens on care at a glance (deadhead? cut back, how far? prune, when? take
 * cuttings, when, and is it big enough?), each a plain answer with its reason and this postcode's month, then the
 * "don't" mistakes, the year's jobs and the how-tos.
 */

const QUESTION: Record<GlanceAnswer['question'], string> = { deadhead: 'Deadhead?', cutBack: 'Cut back?', prune: 'Prune?', cuttings: 'Take cuttings?' };
const ANSWER: Record<GlanceAnswer['answer'], string> = { yes: 'Yes', no: 'No', optional: 'If you like' };
const HOW_FAR: Record<string, string> = { 'tidy up': 'A tidy-up', 'by a third': 'By a third', 'by half': 'By half', 'to the ground': 'To the ground' };
const CUTTING: Record<string, string> = { softwood: 'Softwood (soft new tips)', 'semi-hardwood': 'Semi-hardwood (firm new growth)', hardwood: 'Hardwood (bare winter stems)', tip: 'Tip cuttings', root: 'Root cuttings', leaf: 'Leaf cuttings' };
const PETS: [keyof CatalogueRecord['safety']['pets'], string][] = [['dogs', 'dogs'], ['cats', 'cats'], ['horses', 'horses']];
const monthOf = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-AU', { month: 'long' });

export interface HowToLink { key: string; title: string }

export function PlantCare(props: {
  record: CatalogueRecord; whereName: string; age: string; count: number; heightCm?: number;
  glance: GlanceAnswer[]; year: CareTask[]; general?: string; weed: 'declared' | 'environmental' | null; state: string | null;
  howTo: (kind: CareTask['kind']) => HowToLink | undefined; onHowTo: (key: string) => void;
  onRemove: () => void; onBack: () => void;
}) {
  const r = props.record;
  const toxic = PETS.filter(([k]) => r.safety.pets[k] === 'toxic').map(([, w]) => w);
  const dont = r.glance?.dont ?? [];
  const link = (h: HowToLink | undefined) => h && (
    <Pressable onPress={() => props.onHowTo(h.key)} accessibilityRole="link" style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.green, textDecorationLine: 'underline' }}>How to: {h.title.toLowerCase()}</Text>
    </Pressable>
  );
  const KIND_OF: Record<GlanceAnswer['question'], CareTask['kind']> = { deadhead: 'deadhead', cutBack: 'cut back', prune: 'prune', cuttings: 'take cuttings' };
  // The year's jobs, by month, without the routine watering and feeding (they're on Home).
  const byMonth = new Map<string, Set<string>>();
  for (const t of props.year) {
    if (t.kind === 'water' || t.kind === 'feed') continue;
    const m = t.date.slice(0, 7);
    byMonth.set(m, new Set([...(byMonth.get(m) ?? []), kindWord(t.kind)]));
  }
  return (
    <Page title={r.identity.names.au} onBack={props.onBack} backLabel="My garden">
      <View style={{ gap: 6 }}>
        {r.identity.latin !== r.identity.names.au && !props.general && <Text style={[text.muted, { fontFamily: F.serifItalic }]}>{r.identity.latin}</Text>}
        <Text style={text.small}>{props.whereName} · {props.age}{props.count > 1 ? ` · ${props.count} plants` : ''}{props.heightCm ? ` · about ${props.heightCm} cm tall` : ''}</Text>
        {!r.provenance.verified && <Unverified note="not yet checked by a person" />}
      </View>
      {props.general && (
        <Card style={{ backgroundColor: T.sage }}>
          <Text style={text.strong}>General care</Text>
          <Text style={text.body}>{props.general}</Text>
        </Card>
      )}
      {props.weed && (
        <Card style={{ backgroundColor: T.redSoft }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Warning size={20} color={T.red} weight="fill" />
            <Text style={[text.strong, { color: T.red, flex: 1 }]}>{props.weed === 'declared' ? `A declared weed in ${props.state}` : `A weed in the bush in ${props.state}`}</Text>
          </View>
          <Text style={text.body}>{props.weed === 'declared' ? 'The law in your state restricts planting, selling or moving it. ' : 'It spreads from gardens into bushland. '}{r.safety.weed?.note}</Text>
        </Card>
      )}

      <Card>
        <Text style={text.h2}>At a glance</Text>
        {props.glance.length === 0 && <Text style={text.muted}>No pruning, deadheading or cuttings advice for this plant yet.</Text>}
        {props.glance.map(g => (
          <View key={g.question} style={{ gap: 4, paddingTop: 10, borderTopWidth: 1, borderColor: T.hair }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Text style={[text.row, { flex: 1 }]}>{QUESTION[g.question]}</Text>
              <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: g.answer === 'no' ? T.fill : T.goSoft }}>
                <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: g.answer === 'no' ? T.ink : T.green }}>
                  {ANSWER[g.answer]}{g.answer !== 'no' && g.next ? (g.now ? ', now' : `, ${monthOf(g.next)}`) : ''}
                </Text>
              </View>
            </View>
            {g.howFar && g.answer !== 'no' && <Text style={text.strong}>{HOW_FAR[g.howFar] ?? g.howFar}</Text>}
            {g.cutting && <Text style={text.strong}>{CUTTING[g.cutting] ?? g.cutting}</Text>}
            <Text style={text.body}>{g.why}</Text>
            {g.answer !== 'no' && g.howTo && <Text style={text.muted}>{g.howTo}</Text>}
            {g.ready && <Text style={text.muted}>{g.ready}</Text>}
            {g.answer !== 'no' && link(props.howTo(KIND_OF[g.question]))}
          </View>
        ))}
      </Card>

      {dont.length > 0 && (
        <Card>
          <Text style={text.h2}>Don't</Text>
          {dont.map((d, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Text style={text.strong}>{d.what}</Text>
              <Text style={text.body}>{d.why}</Text>
            </View>
          ))}
        </Card>
      )}

      {byMonth.size > 0 && (
        <Card>
          <Text style={text.h2}>The year ahead</Text>
          <Text style={text.small}>Months worked out from your postcode's climate. Watering and feeding are on Home.</Text>
          {[...byMonth].map(([m, kinds]) => (
            <View key={m} style={{ flexDirection: 'row', gap: 12 }}>
              <Text style={[text.strong, { width: 92 }]}>{monthOf(`${m}-01`)}</Text>
              <Text style={[text.body, { flex: 1 }]}>{[...kinds].map((k, i) => (i ? k.toLowerCase() : k)).join(', ')}</Text>
            </View>
          ))}
        </Card>
      )}

      {(toxic.length > 0 || r.safety.toxicParts.length > 0) && (
        <Card>
          <Label>Safety</Label>
          {toxic.length > 0 && <Text style={text.body}>Toxic to {toxic.join(', ').replace(/, ([^,]*)$/, ' and $1')}.</Text>}
          {r.safety.toxicParts.map((t, i) => <Text key={i} style={text.body}>{t[0].toUpperCase()}{t.slice(1)}</Text>)}
        </Card>
      )}

      <Button label="Remove from my garden" kind="quiet" onPress={props.onRemove} />
    </Page>
  );
}
