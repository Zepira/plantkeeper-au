import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Answers } from '../domain/answers';
import type { PlantRecord } from '../domain/schema';
import { Button, Page } from './kit';
import {
  ExperienceQ, FoodsQ, GoalsQ, HouseholdQ, KeepingQ, PostcodeQ, PriorityQ, QUESTIONS, type QuestionId, SafetyQ, SpaceQ, TimeQ,
} from './questions';
import { T, text } from './theme';

/*
 * The welcome questionnaire (D1 step 10): one question per screen, big answers, skippable at every step.
 * "Skip the rest" goes straight to Start here with the defaults (the "Easy first garden").
 */
export function Welcome(props: {
  answers: Answers; set: (patch: Partial<Answers>) => void; records: PlantRecord[];
  postcode: string; setPostcode: (pc: string) => void; place?: string;
  onDone: (how: 'finished' | 'skipped') => void;
}) {
  const [step, setStep] = useState(0);
  const q = QUESTIONS[step];
  const last = step === QUESTIONS.length - 1;
  const next = () => (last ? props.onDone('finished') : setStep(step + 1));
  const body: Record<QuestionId, React.ReactNode> = {
    postcode: <PostcodeQ postcode={props.postcode} setPostcode={props.setPostcode} place={props.place} />,
    goals: <GoalsQ {...props} />,
    priority: <PriorityQ {...props} />,
    experience: <ExperienceQ {...props} />,
    space: <SpaceQ {...props} />,
    time: <TimeQ {...props} />,
    foods: <FoodsQ {...props} records={props.records} />,
    household: <HouseholdQ {...props} />,
    keeping: <KeepingQ {...props} />,
    safety: <SafetyQ {...props} />,
  };
  return (
    <Page
      title={`Welcome · ${step + 1} of ${QUESTIONS.length}`}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      backLabel="Previous question"
      right={<Pressable onPress={() => props.onDone('skipped')} accessibilityRole="button" style={{ padding: 10 }}><Text style={[text.label, { color: T.green }]}>Skip the rest</Text></Pressable>}
      footer={(
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Button kind="quiet" label="Skip" onPress={next} /></View>
          <View style={{ flex: 2 }}><Button label={last ? 'Done' : 'Next'} onPress={next} /></View>
        </View>
      )}
    >
      <View style={{ height: 6, borderRadius: 3, backgroundColor: T.hair, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: QUESTIONS.length, now: step + 1 }}>
        <View style={{ height: 6, width: `${((step + 1) / QUESTIONS.length) * 100}%`, backgroundColor: T.green }} />
      </View>
      <Text style={text.serif} accessibilityRole="header">{q.title}</Text>
      {q.why ? <Text style={text.muted}>{q.why}</Text> : null}
      {body[q.id]}
    </Page>
  );
}
