import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MapPin, Plus, Trash } from 'phosphor-react-native';

import {
  AGE_BANDS, APPETITE, AWAY, type AgeBand, type Amount, type Answers, COOL_SPOT, DIET, EATING, EXPERIENCE, FREEZER, FRIDGE, GOALS, LOOKS, PETS, PUT_BY, SPACE, STARCHES, TIME,
} from '../domain/answers';
import { estimateConsumption } from '../domain/consumption';
import { MODEL_DATA } from '../data/consumption';
import type { FoodGroup, PlantRecord } from '../domain/schema';
import { Choice, Chip, Label } from './kit';
import { F, T, text } from './theme';

/*
 * The welcome questions, one component each. The welcome flow shows them one per screen; Settings › About us shows
 * them all as one form. Each takes the answers and a patch function.
 */

export interface QProps { answers: Answers; set: (patch: Partial<Answers>) => void }

export type QuestionId = 'postcode' | 'goals' | 'experience' | 'space' | 'time' | 'foods' | 'household' | 'keeping' | 'safety';
export const QUESTIONS: { id: QuestionId; title: string; why?: string }[] = [
  { id: 'postcode', title: 'Where is your garden?', why: 'Your postcode sets the planting dates: we use its own climate, not a zone.' },
  { id: 'goals', title: 'What do you want from your garden?', why: 'Pick any.' },
  { id: 'experience', title: 'Have you grown food before?' },
  { id: 'space', title: 'How much space do you have?' },
  { id: 'time', title: 'How much time a week?' },
  { id: 'foods', title: 'What does your family eat?', why: 'Tap a food once for "some", again for "loads", again for "a little". We plan around what you actually eat.' },
  { id: 'household', title: 'Who\'s at home?', why: 'Optional. It lets us estimate how much your family eats in a year. It stays private to your account and is used for nothing else.' },
  { id: 'keeping', title: 'How do you keep food?', why: 'Optional. So we know how long a harvest lasts in your house: a pumpkin on a cool shelf, beans in the freezer.' },
  { id: 'safety', title: 'Pets or small children at home?', why: 'Only used to warn you about plants with parts that aren\'t safe to eat.' },
];

const GOAL_WORD: Record<(typeof GOALS)[number], string> = {
  learn: 'Learn to grow food', 'save money': 'Save money', 'feed the family': 'Feed the family', 'fresh herbs': 'Fresh herbs',
  kids: 'Something for the kids', 'flowers for bees': 'Flowers for bees',
};
const EXP_WORD: Record<(typeof EXPERIENCE)[number], [string, string]> = {
  none: ['Never grown anything', 'We\'ll start with the easiest things'], some: ['A few things', 'Some herbs or a tomato or two'],
  experienced: ['I garden already', 'Skip the basics'],
};
const SPACE_WORD: Record<(typeof SPACE)[number], [string, string]> = {
  pots: ['Pots or a balcony', 'Containers only'], beds: ['A bed or two', 'A raised bed or a small patch'],
  backyard: ['A backyard', 'Room for beds and a fruit tree'], 'big yard': ['A big yard', 'Room for an orchard'],
};
const TIME_WORD: Record<(typeof TIME)[number], string> = { '15 min': 'About 15 minutes', '1 hour': 'About an hour', more: 'More than that' };
const AGE_WORD: Record<AgeBand, string> = { '0-3': 'Under 4', '4-8': '4–8', '9-13': '9–13', '14-18': '14–18', adult: 'Adult', '70+': '70+' };
const EATING_WORD: Record<(typeof EATING)[number], string> = { usual: 'Our usual', 'bit more veg': 'A bit more veg', guidelines: 'The dietary guidelines' };
const AWAY_WORD: Record<(typeof AWAY)[number], string> = { 'mostly home': 'Mostly at home', 'about half': 'About half out', 'often out': 'Often out' };
const AMOUNT_NEXT: Record<Amount | 'off', Amount | 'off'> = { off: 'some', some: 'loads', loads: 'a little', 'a little': 'off' };
export const GROUP_WORD: Record<FoodGroup, string> = { salad: 'Salad', 'cooking veg': 'Cooking veg', 'roots and storage': 'Roots and storage', fruit: 'Fruit', herbs: 'Herbs' };

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

export function PostcodeQ({ postcode, setPostcode, place }: { postcode: string; setPostcode: (pc: string) => void; place?: string }) {
  const [pc, setPc] = useState(postcode);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.card, borderRadius: 18, borderWidth: 2, borderColor: T.hair, paddingHorizontal: 18, minHeight: 60 }}>
        <MapPin size={20} color={T.ink2} weight={pc.length === 4 ? 'fill' : 'regular'} />
        <TextInput value={pc} onChangeText={v => { const c = v.replace(/\D/g, '').slice(0, 4); setPc(c); if (c.length === 4) setPostcode(c); }}
          inputMode="numeric" maxLength={4} placeholder="Postcode, e.g. 3175" placeholderTextColor={T.placeholder} accessibilityLabel="Postcode"
          style={{ flex: 1, fontFamily: F.semi, fontSize: 20, lineHeight: 26, color: T.ink, outlineStyle: 'none' } as object} />
      </View>
      {place ? <Text style={text.small}>{place}</Text> : null}
    </View>
  );
}

export function GoalsQ({ answers, set }: QProps) {
  return <View style={{ gap: 10 }}>{GOALS.map(g => <Choice key={g} multi label={GOAL_WORD[g]} on={answers.goals.includes(g)} onPress={() => set({ goals: toggle(answers.goals, g) })} />)}</View>;
}

export function ExperienceQ({ answers, set }: QProps) {
  return <View style={{ gap: 10 }}>{EXPERIENCE.map(e => <Choice key={e} label={EXP_WORD[e][0]} hint={EXP_WORD[e][1]} on={answers.experience === e} onPress={() => set({ experience: e })} />)}</View>;
}

export function SpaceQ({ answers, set }: QProps) {
  return (
    <View style={{ gap: 10 }}>
      {SPACE.map(s => <Choice key={s} label={SPACE_WORD[s][0]} hint={SPACE_WORD[s][1]} on={answers.space === s} onPress={() => set({ space: s })} />)}
      <Label>Do you rent or own?</Label>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Choice label="We rent" hint="Pots and portable beds" on={answers.renting} onPress={() => set({ renting: true })} /></View>
        <View style={{ flex: 1 }}><Choice label="We own" on={!answers.renting} onPress={() => set({ renting: false })} /></View>
      </View>
    </View>
  );
}

export function TimeQ({ answers, set }: QProps) {
  return <View style={{ gap: 10 }}>{TIME.map(t => <Choice key={t} label={TIME_WORD[t]} on={answers.time === t} onPress={() => set({ time: t })} />)}</View>;
}

export function FoodsQ({ answers, set, records }: QProps & { records: PlantRecord[] }) {
  const groups = (Object.keys(GROUP_WORD) as FoodGroup[]).map(g => [g, records.filter(r => r.kitchen.foodGroup === g)] as const).filter(([, rs]) => rs.length);
  const cycle = (id: string) => {
    const now = answers.foods[id] ?? 'off', next = AMOUNT_NEXT[now];
    const foods = { ...answers.foods };
    if (next === 'off') delete foods[id]; else foods[id] = next;
    const dislikes = { ...answers.dislikes };
    delete dislikes[id];
    set({ foods, dislikes });
  };
  const dislike = (id: string) => {
    const dislikes = { ...answers.dislikes };
    if (dislikes[id]) delete dislikes[id]; else dislikes[id] = true;
    const foods = { ...answers.foods };
    delete foods[id];
    set({ dislikes, foods });
  };
  const own = (r: PlantRecord) => r.id.startsWith('own-');
  return (
    <View style={{ gap: 14 }}>
      {groups.map(([g, rs]) => (
        <View key={g} style={{ gap: 8 }}>
          <Label>{GROUP_WORD[g]}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {rs.map(r => <Chip key={r.id} label={`${r.identity.names.au}${own(r) ? ' (yours)' : ''}`} on={!!answers.foods[r.id]} sub={answers.foods[r.id]} onPress={() => cycle(r.id)} />)}
          </View>
        </View>
      ))}
      <Label>We don't like…</Label>
      <Text style={text.small}>We'll never suggest these.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {records.filter(r => r.kitchen.foodGroup && !answers.foods[r.id]).map(r => (
          <Chip key={r.id} label={r.identity.names.au} on={!!answers.dislikes[r.id]} onPress={() => dislike(r.id)} />
        ))}
      </View>
    </View>
  );
}

export function HouseholdQ({ answers, set }: QProps) {
  const people = Object.entries(answers.household);
  const put = (id: string, p: Answers['household'][string] | null) => {
    const household = { ...answers.household };
    if (p) household[id] = p; else delete household[id];
    set({ household });
  };
  const add = () => {
    let n = people.length + 1;
    while (answers.household[`p${n}`]) n += 1;
    put(`p${n}`, { ageBand: 'adult', appetite: 'average' });
  };
  return (
    <View style={{ gap: 12 }}>
      {!people.length && <Text style={text.muted}>No one added: we'll assume two adults.</Text>}
      {people.map(([id, p], i) => (
        <View key={id} style={{ backgroundColor: T.card, borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: T.hair }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[text.strong, { flex: 1 }]}>Person {i + 1}</Text>
            <Pressable onPress={() => put(id, null)} accessibilityRole="button" accessibilityLabel={`Remove person ${i + 1}`} style={{ padding: 8 }}><Trash size={18} color={T.ink2} /></Pressable>
          </View>
          <Row label="Age">{AGE_BANDS.map(a => <Chip key={a} label={AGE_WORD[a]} on={p.ageBand === a} onPress={() => put(id, { ...p, ageBand: a })} />)}</Row>
          <Row label="Appetite">{APPETITE.map(a => <Chip key={a} label={a === 'average' ? 'Average' : a === 'small' ? 'Small eater' : 'Big eater'} on={p.appetite === a} onPress={() => put(id, { ...p, appetite: a })} />)}</Row>
          <Row label="Sex (optional, for the guideline serves)">
            <Chip label="Not saying" on={!p.sex} onPress={() => put(id, { ageBand: p.ageBand, appetite: p.appetite })} />
            <Chip label="Female" on={p.sex === 'female'} onPress={() => put(id, { ...p, sex: 'female' })} />
            <Chip label="Male" on={p.sex === 'male'} onPress={() => put(id, { ...p, sex: 'male' })} />
          </Row>
        </View>
      ))}
      <Pressable onPress={add} accessibilityRole="button" style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: T.hair2 }}>
        <Plus size={18} color={T.green} /><Text style={[text.row, { color: T.green }]}>Add a person</Text>
      </Pressable>
    </View>
  );
}

const COOL_WORD: Record<(typeof COOL_SPOT)[number], string> = { none: 'None', 'a shelf': 'A shelf', plenty: 'Plenty' };
const FRIDGE_WORD: Record<(typeof FRIDGE)[number], string> = { 'a crisper': 'Just the crisper', 'a spare fridge': 'A spare fridge' };
const FREEZER_WORD: Record<(typeof FREEZER)[number], string> = { 'a drawer': 'A drawer (about 20 L)', 'half a freezer': 'Half a freezer (about 60 L)', 'a chest freezer': 'A chest freezer (150 L or more)' };
const PUT_BY_WORD: Record<(typeof PUT_BY)[number], string> = { freeze: 'Freeze', bottle: 'Bottle (passata, jam, pickles)', dry: 'Dry' };

/** How the household keeps food: for the pantry (how long a harvest lasts in this house). */
export function KeepingQ({ answers, set }: QProps) {
  const k = answers.keeping;
  const put = (patch: Partial<Answers['keeping']>) => set({ keeping: { ...k, ...patch } });
  return (
    <View style={{ gap: 10 }}>
      <Row label="A cool, dark spot (a cupboard, under the house, the garage)">{COOL_SPOT.map(x => <Chip key={x} label={COOL_WORD[x]} on={k.coolSpot === x} onPress={() => put({ coolSpot: x })} />)}</Row>
      <Row label="Fridge room for the garden">{FRIDGE.map(x => <Chip key={x} label={FRIDGE_WORD[x]} on={k.fridge === x} onPress={() => put({ fridge: x })} />)}</Row>
      <Row label="Freezer room">{FREEZER.map(x => <Chip key={x} label={FREEZER_WORD[x]} on={k.freezer === x} onPress={() => put({ freezer: x })} />)}</Row>
      <Row label="We put food by">{PUT_BY.map(x => <Chip key={x} label={PUT_BY_WORD[x]} on={k.putBy.includes(x)} onPress={() => put({ putBy: toggle(k.putBy, x) })} />)}</Row>
      <Choice multi label="We share or swap spare food" on={k.share} onPress={() => put({ share: !k.share })} />
    </View>
  );
}

export function SafetyQ({ answers, set }: QProps) {
  return (
    <View style={{ gap: 10 }}>
      <Row label="Pets">{PETS.map(p => <Chip key={p} label={p[0].toUpperCase() + p.slice(1)} on={answers.pets.includes(p)} onPress={() => set({ pets: toggle(answers.pets, p) })} />)}</Row>
      <Choice multi label="Small children at home" on={answers.children} onPress={() => set({ children: !answers.children })} />
    </View>
  );
}

const DIET_WORD: Record<(typeof DIET)[number], string> = { 'meat most days': 'Meat most days', 'meat sometimes': 'Meat sometimes', vegetarian: 'Vegetarian', vegan: 'Vegan' };
const STARCH_WORD: Record<(typeof STARCHES)[number], string> = { potatoes: 'Potatoes', rice: 'Rice', pasta: 'Pasta', bread: 'Bread', 'sweet potato': 'Sweet potato', pumpkin: 'Pumpkin' };
const LOOKS_WORD: Record<(typeof LOOKS)[number], string> = { less: 'We eat less', 'about right': 'About right', more: 'We eat more' };
/** A full shopping bag of vegetables, kg (assumed: CONSUMPTION-MODEL step 8a). */
const BAG_KG = 4.5;

/** Settings only: how the family eats now, for the consumption estimate. */
export function EatingQ({ answers, set }: QProps) {
  // The estimate as one picture, to check against: every vegetable, bought ones too (not only the ticked foods).
  const e = estimateConsumption({ ...answers, looks: undefined }, MODEL_DATA);
  const vegWeek = Object.entries(e.categories).filter(([g]) => g !== 'fruit').reduce((t, [, c]) => t + c.kgPerYear.typical, 0) / 52;
  const bags = vegWeek / BAG_KG;
  const bagWords = bags < 0.4 ? 'less than half a shopping bag' : bags < 0.65 ? 'about half a shopping bag' : bags < 0.9 ? 'most of a shopping bag' : bags < 1.25 ? 'about one full shopping bag' : `roughly ${Math.round(bags)} full shopping bags`;
  // Starches: tap to add in order (the first is the one you eat most); tap again to take it off.
  const tapStarch = (x: (typeof STARCHES)[number]) => set({ starches: answers.starches.includes(x) ? answers.starches.filter(y => y !== x) : [...answers.starches, x] });
  return (
    <View style={{ gap: 10 }}>
      <Row label="How do you eat now?">{EATING.map(x => <Chip key={x} label={EATING_WORD[x]} on={answers.eating === x} onPress={() => set({ eating: x })} />)}</Row>
      <Row label="How do you mostly eat?">{DIET.map(x => <Chip key={x} label={DIET_WORD[x]} on={answers.diet === x} onPress={() => set({ diet: x })} />)}</Row>
      <Row label="On your plate most weeks (tap the one you eat most first)">
        {STARCHES.map(x => {
          const at = answers.starches.indexOf(x);
          return <Chip key={x} label={at >= 0 ? `${at + 1}. ${STARCH_WORD[x]}` : STARCH_WORD[x]} on={at >= 0} onPress={() => tapStarch(x)} />;
        })}
      </Row>
      <Row label="Eating out">{AWAY.map(a => <Chip key={a} label={AWAY_WORD[a]} on={answers.away === a} onPress={() => set({ away: a })} />)}</Row>
      <View style={{ gap: 6, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
        <Text style={text.body}>
          We think your household eats <Text style={text.strong}>about {vegWeek < 10 ? vegWeek.toFixed(1) : Math.round(vegWeek)} kg of vegetables a week</Text>, {bagWords}. Does that look right?
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LOOKS.map(x => <Chip key={x} label={LOOKS_WORD[x]} on={(answers.looks ?? 'about right') === x} onPress={() => set({ looks: x })} />)}
        </View>
        <Text style={text.small}>"Less" takes a quarter off every food, "more" adds about a third. Your harvest notes tune it further each season.</Text>
      </View>
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={text.small}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

/**
 * Settings only: their own figures for the foods they eat, kg a year. Each shows our estimate; a figure typed in
 * replaces it (0 = don't plan any), blank goes back to the estimate. And "auto-calculate everything".
 */
export function AmountsQ({ answers, set, records }: QProps & { records: PlantRecord[] }) {
  const [typed, setTyped] = useState<Record<string, string>>({});
  const estimate = estimateConsumption({ ...answers, amounts: {} }, MODEL_DATA);
  const ours = Object.fromEntries(estimate.foods.map(f => [f.id, f.kgPerYear.typical]));
  const foods = records.filter(r => r.kitchen.foodGroup && (answers.foods[r.id] || answers.amounts[r.id] != null) && ours[r.id] != null);
  const put = (id: string, v: string) => {
    const amounts = { ...answers.amounts };
    const n = Number(v.replace(',', '.'));
    if (v.trim() === '' || Number.isNaN(n)) delete amounts[id]; else amounts[id] = Math.max(0, Math.min(2000, Math.round(n * 10) / 10));
    set({ amounts });
  };
  return (
    <View style={{ gap: 10 }}>
      <Choice multi label="Auto-calculate everything" hint="Best for a first year: we size the whole plan from your family each time you save, as much of the year as you can eat, store or preserve."
        on={answers.autoPlan} onPress={() => set({ autoPlan: !answers.autoPlan })} />
      {foods.length === 0 ? <Text style={text.small}>Tick the foods your family eats (above) to see how much we think you eat.</Text> : (
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
            <Text style={[text.small, { flex: 1 }]}>Food</Text>
            <Text style={[text.small, { width: 90, textAlign: 'right' }]}>We think</Text>
            <Text style={[text.small, { width: 96, textAlign: 'right' }]}>Your kg a year</Text>
          </View>
          {foods.map(r => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderColor: T.hair }}>
              <Text style={[text.body, { flex: 1 }]}>{r.identity.names.au}</Text>
              <Text style={[text.body, { width: 90, textAlign: 'right', color: T.ink2 }]}>{ours[r.id] < 10 ? ours[r.id].toFixed(1) : Math.round(ours[r.id])} kg</Text>
              <TextInput value={typed[r.id] ?? (answers.amounts[r.id] != null ? String(answers.amounts[r.id]) : '')} placeholder="auto"
                placeholderTextColor={T.placeholder} inputMode="decimal" accessibilityLabel={`${r.identity.names.au}: your kg a year`}
                onChangeText={v => { setTyped(t => ({ ...t, [r.id]: v })); put(r.id, v); }}
                style={{ width: 96, minHeight: 40, borderRadius: 10, backgroundColor: T.tile, paddingHorizontal: 10, textAlign: 'right', fontFamily: F.sans, fontSize: 15, color: T.ink, outlineStyle: 'none' } as object} />
            </View>
          ))}
          <Text style={text.small}>Leave a food on "auto" and we work it out; type 0 to leave it out of your plan.</Text>
        </View>
      )}
    </View>
  );
}
