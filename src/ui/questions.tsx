import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MapPin, Plus, Trash } from 'phosphor-react-native';

import {
  AGE_BANDS, APPETITE, AWAY, type AgeBand, type Answers, PRIORITY, type Priority, priorityOf, COOL_SPOT, DIET, EATING, EXPERIENCE, FREEZER, FRIDGE, GOALS, LOOKS, PETS, PUT_BY, SPACE, STARCHES, TIME,
} from '../domain/answers';
import {
  type EatPer, type EatUnit, amountFromKg, amountsFromTicks, estimateConsumption, foodDefaults, foodUnits, kgFromAmount, niceAmount, unitFor,
} from '../domain/consumption';
import { MODEL_DATA } from '../data/consumption';
import type { FoodGroup, PlantRecord } from '../domain/schema';
import { Choice, Chip, Label } from './kit';
import { F, T, text } from './theme';

/*
 * The welcome questions, one component each. The welcome flow shows them one per screen; Settings › About us shows
 * them all as one form. Each takes the answers and a patch function.
 */

export interface QProps { answers: Answers; set: (patch: Partial<Answers>) => void }

export type QuestionId = 'postcode' | 'goals' | 'priority' | 'experience' | 'space' | 'time' | 'foods' | 'household' | 'keeping' | 'safety';
export const QUESTIONS: { id: QuestionId; title: string; why?: string }[] = [
  { id: 'postcode', title: 'Where is your garden?', why: 'Your postcode sets the planting dates: we use its own climate, not a zone.' },
  { id: 'goals', title: 'What do you want from your garden?', why: 'Pick any.' },
  { id: 'priority', title: 'What matters most?', why: 'A garden can\'t grow everything. When space is short, this decides what gets it.' },
  { id: 'experience', title: 'Have you grown food before?' },
  { id: 'space', title: 'How much space do you have?' },
  { id: 'time', title: 'How much time a week?' },
  { id: 'household', title: 'Who\'s at home?', why: 'Optional. It lets us estimate how much your family eats in a year. It stays private to your account and is used for nothing else.' },
  { id: 'foods', title: 'What does your family eat?', why: 'Roughly how much of each. The grey numbers are our estimate for your household: leave them if you\'re not sure, change what looks wrong, and choose "Don\'t eat" for anything you never buy.' },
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
const UNIT_WORD: Record<EatUnit, string> = { kg: 'kg', bunch: 'bunches', punnet: 'punnets', each: 'each' };
const EAT_PER: EatPer[] = ['week', 'month'];
const PER_WORD: Record<EatPer, string> = { week: 'A week', month: 'A month' };
/** Foods shown in each group before "Show more": the ones the household eats most of. */
const FOODS_SHOWN = 6;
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

export const PRIORITY_WORD: Record<Priority, [string, string]> = {
  money: ['Save the most money', 'Herbs, salad leaves, tomatoes and berries first: what costs most in a shop. Potatoes, onions and carrots only if there\'s room.'],
  food: ['Grow the most food', 'The most kilos for the space: potatoes, carrots, pumpkin and other fillers alongside the rest.'],
  both: ['A balance of both', 'Some of each: weighed by what it saves and by how much it gives.'],
};

/** What the plan is chosen for when space is short. Shows what their goals imply until they choose. */
export function PriorityQ({ answers, set }: QProps) {
  const now = priorityOf(answers);
  return <View style={{ gap: 10 }}>{PRIORITY.map(p => <Choice key={p} label={PRIORITY_WORD[p][0]} hint={PRIORITY_WORD[p][1]} on={now === p} onPress={() => set({ priority: p })} />)}</View>;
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

/**
 * How much of each food the household eats (ADR 0016). Each food shows our estimate in grey; a blank means "about
 * that", "Don't eat" stores 0. Typed a week or a month in the food's own unit, kept as kg a year (answers.amounts).
 */
export function FoodsQ({ answers, set, records }: QProps & { records: PlantRecord[] }) {
  const [per, setPer] = useState<EatPer>('week');
  const [open, setOpen] = useState<Partial<Record<FoodGroup, boolean>>>({});
  const units = useMemo(() => foodUnits(records), [records]);
  // A plan still answered with ticks is read as amounts; it is rewritten that way on the first change here.
  const now = useMemo(() => ({ ...answers, ...amountsFromTicks(answers, MODEL_DATA) }), [answers]);
  const defaults = useMemo(() => foodDefaults(now, MODEL_DATA), [now]);
  const estimate = useMemo(() => estimateConsumption(now, MODEL_DATA), [now]);

  const put = (id: string, kg: number | null) => {
    const amounts = { ...now.amounts };
    if (kg == null) delete amounts[id]; else amounts[id] = kg;
    set({ amounts, foods: {}, dislikes: {} });
  };
  const groups = (Object.keys(GROUP_WORD) as FoodGroup[])
    .map(g => [g, records.filter(r => r.kitchen.foodGroup === g).sort((x, y) => (defaults[y.id] ?? 0) - (defaults[x.id] ?? 0))] as const)
    .filter(([, rs]) => rs.length);
  const kgWeek = (fruit: boolean) => estimate.foods.filter(f => (f.category === 'fruit') === fruit).reduce((n, f) => n + f.kgPerWeek.typical, 0);
  const national = (Object.keys(MODEL_DATA.baselines.categories) as FoodGroup[]).filter(g => g !== 'fruit').reduce((n, g) => n + MODEL_DATA.baselines.categories[g].gPerPersonDay.typical, 0);

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Amounts are">
        {EAT_PER.map(p => <Chip key={p} label={PER_WORD[p]} on={per === p} onPress={() => setPer(p)} />)}
      </View>
      {groups.map(([g, rs]) => {
        const shown = open[g] ? rs : rs.filter((r, i) => i < FOODS_SHOWN || now.amounts[r.id] != null);
        return (
          <View key={g} style={{ gap: 6 }}>
            <Label>{GROUP_WORD[g]}</Label>
            {shown.map(r => (
              <FoodRow key={`${r.id}-${per}`} name={`${r.identity.names.au}${r.id.startsWith('own-') ? ' (yours)' : ''}`}
                kg={now.amounts[r.id]} unit={unitFor(r.id, units).unit} per={per}
                show={kg => String(niceAmount(amountFromKg(kg, r.id, per, units)))}
                estimate={defaults[r.id] ? String(niceAmount(amountFromKg(defaults[r.id], r.id, per, units))) : ''}
                onChange={n => put(r.id, n == null ? null : kgFromAmount(n, r.id, per, units))} />
            ))}
            {shown.length < rs.length && (
              <Pressable onPress={() => setOpen({ ...open, [g]: true })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={[text.label, { color: T.green }]}>Show {rs.length - shown.length} more</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      <View style={{ backgroundColor: T.tile, borderRadius: 14, padding: 14, gap: 4 }}>
        <Text style={text.strong}>
          About {niceAmount(kgWeek(false))} kg of vegetables and herbs and {niceAmount(kgWeek(true))} kg of fruit a week, from the foods here.
        </Text>
        <Text style={text.small}>
          For comparison, Australians buy about {niceAmount((national * 7) / 1000)} kg of vegetables a person a week, including ones not on this list. A guide, not dietary advice.
        </Text>
      </View>
    </View>
  );
}

function FoodRow({ name, kg, unit, per, show, estimate, onChange }: {
  name: string; kg: number | undefined; unit: EatUnit; per: EatPer; show: (kg: number) => string; estimate: string; onChange: (amount: number | null) => void;
}) {
  const off = kg === 0;
  const [txt, setTxt] = useState(() => (kg != null && kg > 0 ? show(kg) : ''));
  const type = (v: string) => {
    const c = v.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 6);
    setTxt(c);
    const n = parseFloat(c);
    onChange(c === '' || !Number.isFinite(n) ? null : n);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
      <Text style={[text.row, { flex: 1 }, off && { color: T.ink2, textDecorationLine: 'line-through' }]} numberOfLines={1}>{name}</Text>
      {!off && (
        <>
          <TextInput value={txt} onChangeText={type} inputMode="decimal" placeholder={estimate} placeholderTextColor={T.placeholder}
            accessibilityLabel={`${name}: ${UNIT_WORD[unit]} ${PER_WORD[per].toLowerCase()}${estimate ? `. Our estimate is ${estimate}` : ''}`}
            style={{ width: 68, minHeight: 40, textAlign: 'right', paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: T.hair2, backgroundColor: T.card,
              fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
          <Text style={[text.small, { width: 58 }]}>{UNIT_WORD[unit]}</Text>
        </>
      )}
      <Pressable onPress={() => { setTxt(''); onChange(off ? null : 0); }} accessibilityRole="button"
        accessibilityLabel={off ? `We eat ${name}` : `We don't eat ${name}`} style={{ minHeight: 44, minWidth: 84, justifyContent: 'center', alignItems: 'flex-end' }}>
        <Text style={[text.small, { color: off ? T.green : T.ink2 }]}>{off ? 'We eat it' : 'Don\'t eat'}</Text>
      </Pressable>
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

/** Settings only: size the whole plan from the family on each save. */
export function AutoPlanQ({ answers, set }: QProps) {
  return (
    <Choice multi label="Auto-calculate everything" hint="Best for a first year: we size the whole plan from your family each time you save, as much of the year as you can eat, store or preserve."
      on={answers.autoPlan} onPress={() => set({ autoPlan: !answers.autoPlan })} />
  );
}
