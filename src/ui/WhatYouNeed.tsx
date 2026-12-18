import React, { useMemo, useState } from 'react';
import type { Keeping } from '../domain/answers';
import { Text, View } from 'react-native';

import type { Estimate } from '../domain/consumption';
import type { ISODate } from '../domain/dates';
import type { PlantRecord } from '../domain/schema';
import type { Climate } from '../domain/types';
import { type Ambition, type NeedLine, type Proposal, type SpareRoom, type Where, whatYouNeed } from '../domain/whatYouNeed';
import { Button, Card, Choice, Columns, Label, Page, Unverified } from './kit';
import { T, text } from './theme';

/*
 * Tell me what I need (U4b, UX-PLAN §5b): plants first. The foods the family eats (from the welcome questions), how
 * much of them to grow, where and in how much space; the app proposes the pots and beds, with what goes in each and
 * why, and Make my garden builds it, planted, on the map.
 */
const AMBITION: { id: Ambition; label: string; hint: string }[] = [
  { id: 'taste', label: 'A taste', hint: 'Some of each, to try' },
  { id: 'half', label: 'About half', hint: 'Half of what you eat of these' },
  { id: 'most', label: 'As much as we can', hint: 'Nearly all of it' },
];
const WHERE: { id: Where; label: string; hint: string }[] = [
  { id: 'pots', label: 'Pots only', hint: 'A balcony, a courtyard, paving' },
  { id: 'beds', label: 'Beds only', hint: 'Raised beds in the ground' },
  { id: 'mix', label: 'A mix', hint: 'A few of a kind in pots, more in a bed' },
];
const SPACE: { m2: number | null; label: string; hint?: string }[] = [
  { m2: null, label: 'Not sure' },
  { m2: 4, label: 'About 4 m²', hint: 'A small balcony' },
  { m2: 10, label: 'About 10 m²', hint: 'A courtyard, a 3 × 3 m corner' },
  { m2: 25, label: 'About 25 m²', hint: 'A 6 × 4 m patch of yard' },
  { m2: 60, label: 'About 60 m²', hint: 'A big backyard' },
];

/** "6 × 30 cm, 5 × 40 cm and 2 raised beds (1.2 × 2.4 m)". */
function summary(p: Proposal): string {
  const pots = p.pots.reduce((s, q) => s + q.count, 0);
  const parts: string[] = [];
  if (pots) parts.push(`${pots} ${pots === 1 ? 'pot' : 'pots'} (${p.pots.map(q => `${q.count} × ${q.diameterCm} cm`).join(', ')})`);
  if (p.beds.length) {
    const sizes = [...new Set(p.beds.map(b => `${b.widthCm / 100} × ${b.lengthCm / 100} m`))];
    parts.push(`${p.beds.length} raised ${p.beds.length === 1 ? 'bed' : 'beds'} (${sizes.join(', ')})`);
  }
  return parts.join(' and ');
}

export function WhatYouNeed(props: {
  estimate: Estimate | null; records: Record<string, PlantRecord>; climate: Climate | null; today: ISODate;
  /** How the household keeps food: sizes each food by its job. */
  keeping?: Keeping;
  /** The welcome's space answer, for the starting choice. */
  space: 'pots' | 'beds' | 'backyard' | 'big yard';
  onFoods: () => void; onBack: () => void;
  onMake: (p: Proposal) => void; making: boolean;
  /** In reverse: the room left in the open garden's pot gardens, what it would add, and adding it. */
  spare?: { gardenName: string; room: SpareRoom; onAdd: () => string };
}) {
  const { estimate, records, climate } = props;
  const [ambition, setAmbition] = useState<Ambition>('half');
  const [where, setWhere] = useState<Where>(props.space === 'pots' ? 'pots' : props.space === 'beds' ? 'beds' : 'mix');
  const [space, setSpace] = useState<number | null>(props.space === 'pots' ? 4 : null);
  const [added, setAdded] = useState<string | null>(null);
  const proposal = useMemo(() => (estimate && climate ? whatYouNeed({ estimate, records, climate, today: props.today, ambition, where, spaceM2: space, keeping: props.keeping }) : null),
    [estimate, climate, records, props.today, ambition, where, space, props.keeping]);
  const nameOf = (id: string) => records[id]?.identity.names.au ?? id;
  const line = (l: NeedLine) => (
    <View key={l.plantId} style={{ gap: 2, paddingVertical: 6, borderTopWidth: 1, borderColor: T.hair }}>
      <Text style={text.strong}>{nameOf(l.plantId)}</Text>
      <Text style={text.small}>{l.why}</Text>
    </View>
  );

  if (!estimate || !climate) {
    return (
      <Page title="Tell me what I need" onBack={props.onBack}>
        <Card>
          <Text style={text.h2}>{!climate ? 'Add your postcode first' : 'Tick the foods you eat first'}</Text>
          <Text style={text.body}>
            {!climate ? 'What grows, and when, comes from your postcode’s climate.' : 'The amounts come from the foods your family eats and how much of them.'}
          </Text>
          <Button label={!climate ? 'Add your postcode' : 'Tick your foods'} onPress={props.onFoods} />
        </Card>
      </Page>
    );
  }

  const sp = props.spare;
  const spareCard = sp && sp.room.room + sp.room.empty > 0 ? (
    <Card>
      <Text style={text.h2} accessibilityRole="header">Room in {sp.gardenName}</Text>
      <Text style={text.body}>
        {`Room for ${sp.room.room} more 30 cm ${sp.room.room === 1 ? 'pot' : 'pots'}`}{sp.room.empty ? `, and ${sp.room.empty} empty ${sp.room.empty === 1 ? 'pot' : 'pots'}` : ''}.
        {sp.room.picks.length ? ' Here’s what they’d add, for the foods your garden covers least:' : ' Your garden already covers what fits in pots.'}
      </Text>
      {sp.room.picks.map(x => (
        <Text key={x.plantId} style={text.body}>
          {`${x.pots} ${x.pots === 1 ? 'pot' : 'pots'} of ${(records[x.plantId]?.identity.names.au ?? x.plantId).toLowerCase()}`}{x.kgYear != null ? `, about ${x.kgYear} kg a year` : ''}
        </Text>
      ))}
      {sp.room.picks.length > 0 && <Button label={`Add them to ${sp.gardenName}`} onPress={() => setAdded(sp.onAdd())} />}
      {added && <Text style={text.small}>{added}</Text>}
    </Card>
  ) : null;
  const choices = (
    <>
      {spareCard}
      <Card>
        <Text style={text.h2} accessibilityRole="header">How much to grow</Text>
        <Text style={text.small}>Of the {estimate.foods.length} foods you ticked.</Text>
        <View style={{ gap: 8 }}>{AMBITION.map(a => <Choice key={a.id} label={a.label} hint={a.hint} on={ambition === a.id} onPress={() => setAmbition(a.id)} />)}</View>
        <Button kind="quiet" label="Change the foods" onPress={props.onFoods} />
      </Card>
      <Card>
        <Text style={text.h2} accessibilityRole="header">Where will they grow?</Text>
        <View style={{ gap: 8 }}>{WHERE.map(w => <Choice key={w.id} label={w.label} hint={w.hint} on={where === w.id} onPress={() => setWhere(w.id)} />)}</View>
        <Label>How much space</Label>
        <View style={{ gap: 8 }}>{SPACE.map(s => <Choice key={s.label} label={s.label} hint={s.hint} on={space === s.m2} onPress={() => setSpace(s.m2)} />)}</View>
      </Card>
    </>
  );

  const p = proposal!;
  const pots = p.lines.filter(l => l.where === 'pot'), beds = p.lines.filter(l => l.where === 'bed');
  const result = (
    <Card>
      <Text style={text.h2} accessibilityRole="header">What you need</Text>
      {p.lines.length ? (
        <>
          <Text style={text.body}>{summary(p)}.</Text>
          <Text style={text.small}>Takes about {p.footprintM2} m² with paths and gaps between pots.</Text>
          {p.trimmed.length > 0 && <Text style={[text.small, { color: T.ink }]}>To fit {space} m², we {p.trimmed.join(', ')}.</Text>}
          {beds.length > 0 && <><Label>In the beds</Label>{beds.map(line)}</>}
          {pots.length > 0 && <><Label>In pots</Label>{pots.map(line)}</>}
          {p.dropped.length > 0 && (
            <>
              <Label>Left out</Label>
              {p.dropped.map(d => <Text key={d.plantId} style={text.small}>{nameOf(d.plantId)}: {d.why}</Text>)}
            </>
          )}
          <Text style={text.small}>Quick crops are sown in rounds: the garden starts with the first, and Plan my year adds the rest.</Text>
          <Button label={props.making ? 'Making your garden…' : 'Make my garden'} disabled={props.making} onPress={() => props.onMake(p)} />
          <Text style={text.small}>Builds a new garden on the map with these beds and pots, planted. Move anything afterwards.</Text>
        </>
      ) : (
        <Text style={text.body}>Nothing fits that choice: {p.dropped.map(d => `${nameOf(d.plantId)} (${d.why})`).join(', ') || 'no foods to grow'}.</Text>
      )}
      <Unverified note="amounts come from draft yield figures" />
    </Card>
  );
  return (
    <Page title="Tell me what I need" onBack={props.onBack} wide>
      <Text style={text.muted}>Start from the food you want. We’ll work out the pots and beds, and build the garden for you.</Text>
      <Columns main={choices} side={result} />
    </Page>
  );
}
