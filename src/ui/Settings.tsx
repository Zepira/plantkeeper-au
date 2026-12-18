import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import type { Answers } from '../domain/answers';
import type { PlantRecord, PriceUnit } from '../domain/schema';
import { type Prices, pricePerKg, roughly, setPrice } from '../domain/value';
import { FamilyYear, type FamilyYearProps } from './FamilyYear';
import { Button, Card, Chip, Page } from './kit';
import {
  EatingQ, ExperienceQ, FoodsQ, GoalsQ, HouseholdQ, KeepingQ, PostcodeQ, QUESTIONS, SafetyQ, SpaceQ, TimeQ,
} from './questions';
import { F, T, text } from './theme';

/*
 * Settings › About us (D1 step 10): the welcome questions as one editable form. Changing an answer updates the
 * Start here picks and the family's year straight away. Also: how the family eats now, what they usually pay, and
 * their own plants.
 */
export function Settings(props: {
  answers: Answers; set: (patch: Partial<Answers>) => void; records: PlantRecord[];
  postcode: string; setPostcode: (pc: string) => void; place?: string;
  prices: Prices; setPrices: (p: Prices) => void; today: string;
  family: FamilyYearProps | null; ownCount: number;
  onBack: () => void; onYourPlants: () => void; onWelcome: () => void;
  /** Delete my account (ADR 0007); absent when signed out. */
  onDeleteAccount?: () => void;
}) {
  return (
    <Page title="About us" onBack={props.onBack} backLabel="Back to Start here">
      <Text style={text.muted}>Change anything here; your picks and your family's year update as you go.</Text>
      <Section id="postcode"><PostcodeQ postcode={props.postcode} setPostcode={props.setPostcode} place={props.place} /></Section>
      <Section id="goals"><GoalsQ {...props} /></Section>
      <Section id="experience"><ExperienceQ {...props} /></Section>
      <Section id="space"><SpaceQ {...props} /></Section>
      <Section id="time"><TimeQ {...props} /></Section>
      <Section id="foods"><FoodsQ {...props} records={props.records} /></Section>
      <Section id="household"><HouseholdQ {...props} /></Section>
      <Card>
        <Text style={text.h2} accessibilityRole="header">How you eat</Text>
        <Text style={text.small}>For the family's year. "A bit more veg" is halfway between your usual and the dietary guidelines.</Text>
        <EatingQ {...props} />
      </Card>
      <Section id="keeping"><KeepingQ {...props} /></Section>
      <Section id="safety"><SafetyQ {...props} /></Section>
      {props.family && <FamilyYear {...props.family} />}
      <PricesCard records={props.records} answers={props.answers} prices={props.prices} setPrices={props.setPrices} today={props.today} />
      <Card>
        <Text style={text.h2} accessibilityRole="header">Your plants</Text>
        <Text style={text.small}>Add a variety we don't list, or a plant we don't have yet. Only you can see them.</Text>
        <Button kind="quiet" label={props.ownCount ? `Your plants (${props.ownCount})` : 'Add your own plant'} onPress={props.onYourPlants} />
      </Card>
      <Button kind="quiet" label="Go through the welcome questions again" onPress={props.onWelcome} />
      {props.onDeleteAccount && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Your account</Text>
          <Text style={text.small}>Delete your account and everything PlantKeeper keeps for you.</Text>
          <Button kind="quiet" label="Delete my account" onPress={props.onDeleteAccount} />
        </Card>
      )}
    </Page>
  );
}

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  const q = QUESTIONS.find(x => x.id === id)!;
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">{q.title}</Text>
      {q.why ? <Text style={text.small}>{q.why}</Text> : null}
      {children}
    </Card>
  );
}

const UNITS: PriceUnit[] = ['kg', 'bunch', 'punnet', 'each'];

function PricesCard({ records, answers, prices, setPrices, today }: { records: PlantRecord[]; answers: Answers; prices: Prices; setPrices: (p: Prices) => void; today: string }) {
  const ticked = records.filter(r => answers.foods[r.id]);
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">What you usually pay</Text>
      <Text style={text.small}>Optional. Our prices are rough estimates, never current shop prices. Yours replace ours in your own savings estimates.</Text>
      {!ticked.length && <Text style={text.muted}>Tick some foods above first.</Text>}
      {ticked.map(r => <PriceRow key={r.id} record={r} prices={prices} setPrices={setPrices} today={today} />)}
    </Card>
  );
}

function PriceRow({ record, prices, setPrices, today }: { record: PlantRecord; prices: Prices; setPrices: (p: Prices) => void; today: string }) {
  const mine = prices[record.id];
  const ours = pricePerKg(record);
  const [aud, setAud] = useState(mine ? String(mine.aud) : '');
  const [per, setPer] = useState<PriceUnit>(mine?.per ?? record.value.retailAud?.per ?? 'kg');
  const save = (a: string, p: PriceUnit) => {
    const n = Number(a.replace(/[^0-9.]/g, ''));
    setPrices(setPrice(prices, record.id, a.trim() ? { aud: n, per: p } : null, today));
  };
  return (
    <View style={{ gap: 6, borderTopWidth: 1, borderColor: T.hair, paddingTop: 10 }}>
      <Text style={text.strong}>{record.identity.names.au}</Text>
      <Text style={text.small}>{ours ? `Ours: ${roughly(ours)} a kg (a rough estimate).` : 'We don\'t have a price for this.'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: T.tile, borderRadius: 999, paddingHorizontal: 14, minHeight: 44 }}>
          <Text style={text.label}>$</Text>
          <TextInput value={aud} onChangeText={v => { setAud(v); save(v, per); }} inputMode="decimal" placeholder="0.00" placeholderTextColor={T.placeholder}
            accessibilityLabel={`What you usually pay for ${record.identity.names.au}, dollars`}
            style={{ width: 70, fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
        </View>
        {UNITS.map(u => <Chip key={u} label={`per ${u}`} on={per === u} onPress={() => { setPer(u); if (aud.trim()) save(aud, u); }} />)}
      </View>
    </View>
  );
}
