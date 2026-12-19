import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CheckCircle, Minus, Plus } from 'phosphor-react-native';

import { QUICK_BEDS_MAX } from '../domain/gardenMap';
import { QUICK_POTS_MAX } from '../domain/pots';
import type { Journey, StepId } from '../domain/journey';
import { Button, Chip, Page } from './kit';
import { F, T, card, text } from './theme';

/*
 * Getting started (ADR 0016): the four steps, in order, with what's done and what's next. It takes the place of the
 * doors after the welcome questions and sits at the top of Start here until a plan exists. Nothing is locked: every
 * step opens at any time.
 */

/** Bed sizes offered by the quick start, cm (short side, long side). The first is the usual raised bed. */
export const BED_SIZES: { w: number; l: number; label: string }[] = [
  { w: 120, l: 240, label: '1.2 × 2.4 m' },
  { w: 120, l: 120, label: '1.2 × 1.2 m' },
  { w: 100, l: 200, label: '1 × 2 m' },
  { w: 90, l: 180, label: '0.9 × 1.8 m' },
  { w: 120, l: 300, label: '1.2 × 3 m' },
];

/** Pot sizes offered by the quick start, cm across. */
export const POT_CHOICES = [30, 40, 50];

export interface GettingStartedProps {
  journey: Journey;
  /** A line under each step saying where it stands ("4 people in 3178", "3 beds, 8.6 m²"). */
  status: Partial<Record<StepId, string>>;
  onEat: () => void;
  onMap: () => void;
  onNeed: () => void;
  onSummary: () => void;
  onPlan: () => void;
  /** Quick start: make this many equal beds. */
  onMakeBeds: (count: number, widthCm: number, lengthCm: number) => void;
  /** Quick start: make a pot garden with room for this many pots of a size. */
  onMakePots: (count: number, diameterCm: number) => void;
}

const TITLE: Record<StepId, string> = { eat: 'About you and what you eat', garden: 'Your garden', summary: 'Your growing summary', plan: 'Plan it' };
const LINE: Record<StepId, string> = {
  eat: 'Your postcode, who\'s at home and roughly how much of each food you eat. Our estimates are filled in, so it\'s quick.',
  garden: 'The beds and pots you have, at their real size. Make a quick start or draw them on the map.',
  summary: 'What this garden can give your family through the year, before you plant anything.',
  plan: 'One button lays out the year from your summary: what goes in which bed, when, and what follows it.',
};

export function GettingStarted(props: GettingStartedProps) {
  const { journey } = props;
  const [quick, setQuick] = useState<false | 'beds' | 'pots'>(false);
  const [count, setCount] = useState(2);
  const [size, setSize] = useState(0);
  const [pots, setPots] = useState(6);
  const [potSize, setPotSize] = useState(1);
  const hasGarden = journey.steps.find(s => s.id === 'garden')!.done;

  const actions: Record<StepId, React.ReactNode> = {
    eat: <Button label={journey.next === 'eat' ? 'Answer the questions' : 'Change your answers'} kind={journey.next === 'eat' ? 'go' : 'quiet'} onPress={props.onEat} />,
    garden: quick ? (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="What you grow in">
          <Chip label="Raised beds" on={quick === 'beds'} onPress={() => setQuick('beds')} />
          <Chip label="Pots" on={quick === 'pots'} onPress={() => setQuick('pots')} />
        </View>
        {quick === 'beds' ? (
          <>
            <Text style={text.small}>How many beds?</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Stepper label="Fewer beds" disabled={count <= 1} onPress={() => setCount(count - 1)}><Minus size={18} color={T.ink} /></Stepper>
              <Text style={[text.h2, { minWidth: 28, textAlign: 'center' }]} accessibilityLabel={`${count} beds`}>{count}</Text>
              <Stepper label="More beds" disabled={count >= QUICK_BEDS_MAX} onPress={() => setCount(count + 1)}><Plus size={18} color={T.ink} /></Stepper>
            </View>
            <Text style={text.small}>How big is each?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {BED_SIZES.map((z, i) => <Chip key={z.label} label={z.label} on={size === i} onPress={() => setSize(i)} />)}
            </View>
            <Text style={text.small}>They go in a row with a path between. Move, turn or resize them on the map afterwards.</Text>
            <Button label={`Make ${count} bed${count === 1 ? '' : 's'}`} onPress={() => { props.onMakeBeds(count, BED_SIZES[size].w, BED_SIZES[size].l); setQuick(false); }} />
          </>
        ) : (
          <>
            <Text style={text.small}>About how many pots do you have room for?</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Stepper label="Fewer pots" disabled={pots <= 1} onPress={() => setPots(pots - 1)}><Minus size={18} color={T.ink} /></Stepper>
              <Text style={[text.h2, { minWidth: 28, textAlign: 'center' }]} accessibilityLabel={`${pots} pots`}>{pots}</Text>
              <Stepper label="More pots" disabled={pots >= QUICK_POTS_MAX} onPress={() => setPots(pots + 1)}><Plus size={18} color={T.ink} /></Stepper>
            </View>
            <Text style={text.small}>About how big?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {POT_CHOICES.map((d, i) => <Chip key={d} label={`${d} cm across`} on={potSize === i} onPress={() => setPotSize(i)} />)}
            </View>
            <Text style={text.small}>This makes a space for them (a balcony, a step, some paving). The plan then adds each pot, the right size for its plant.</Text>
            <Button label={`Make room for ${pots} pot${pots === 1 ? '' : 's'}`} onPress={() => { props.onMakePots(pots, POT_CHOICES[potSize]); setQuick(false); }} />
          </>
        )}
        <Button kind="quiet" label="Cancel" onPress={() => setQuick(false)} />
      </View>
    ) : (
      <View style={{ gap: 8 }}>
        <Button label={hasGarden ? 'Add more beds' : 'Quick start: how many beds?'} kind={journey.next === 'garden' ? 'go' : 'quiet'} onPress={() => setQuick('beds')} />
        <Button kind="quiet" label={hasGarden ? 'Add room for pots' : 'I grow in pots'} onPress={() => setQuick('pots')} />
        <Button kind="quiet" label={hasGarden ? 'Change it on the map' : 'Draw it on the map'} onPress={props.onMap} />
        {!hasGarden && <Button kind="quiet" label="No garden yet: tell me what I need" onPress={props.onNeed} />}
      </View>
    ),
    summary: <Button label="See your growing summary" kind={journey.next === 'summary' ? 'go' : 'quiet'} onPress={props.onSummary} />,
    plan: <Button label={journey.complete ? 'Open your plan' : 'Plan it for me'} kind={journey.next === 'plan' ? 'go' : 'quiet'} onPress={props.onPlan} />,
  };

  return (
    <View style={{ gap: 12 }}>
      {journey.steps.map((s, i) => {
        const next = journey.next === s.id;
        // The summary and the plan need a garden to work on; the first two steps are always open.
        const reachable = s.done || s.id === 'eat' || s.id === 'garden' || hasGarden;
        return (
          <View key={s.id} style={[card, { padding: 20, gap: 10 }, next && { borderWidth: 2, borderColor: T.green }]}
            accessibilityLabel={`Step ${i + 1} of ${journey.steps.length}: ${TITLE[s.id]}. ${s.done ? 'Done' : next ? 'Next' : 'To do'}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {s.done ? <CheckCircle size={30} color={T.green} weight="fill" /> : (
                <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: next ? T.green : T.hair2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: next ? T.green : T.ink2 }}>{i + 1}</Text>
                </View>
              )}
              <Text style={[text.h2, { flex: 1 }]} accessibilityRole="header">{TITLE[s.id]}</Text>
            </View>
            <Text style={text.body}>{props.status[s.id] ?? LINE[s.id]}</Text>
            {reachable ? actions[s.id] : <Text style={text.small}>Once your garden is in.</Text>}
          </View>
        );
      })}
    </View>
  );
}

function Stepper({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: T.tile, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
      {children}
    </Pressable>
  );
}

/** The checklist as its own page: where the welcome questions lead. */
export function GettingStartedPage({ children, onLater, onMine }: { children: React.ReactNode; onLater: () => void; onMine?: () => void }) {
  return (
    <Page title="Getting started">
      <Text style={text.serif} accessibilityRole="header">Four steps to a planned garden</Text>
      <Text style={text.muted}>In order, or any way you like: every step can be opened and changed later.</Text>
      {children}
      <Button kind="quiet" label="Not yet: show me what to plant first" onPress={onLater} />
      {onMine && <Button kind="quiet" label="I have plants already: look after them" onPress={onMine} />}
    </Page>
  );
}
