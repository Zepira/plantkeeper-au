import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { GearSix, MapTrifold } from 'phosphor-react-native';

import { toEnginePlant } from '../domain/catalogue';
import type { Recommendation, StartHere as Picks } from '../domain/recommend';
import type { Tip } from '../domain/tips';
import { Account } from './Account';
import { FamilyYear, type FamilyYearProps } from './FamilyYear';
import { PlantTile } from './icons';
import { Button, Card, Page, Unverified } from './kit';
import { PostcodeQ } from './questions';
import { T, round, text } from './theme';

/*
 * Start here (D1 step 11): what to plant first, from the welcome answers, in three groups, with beginner tips and
 * the family's year.
 */
export function StartHere(props: {
  picks: Picks; tips: Tip[]; place: string; skipped: boolean; renting: boolean; family: FamilyYearProps | null;
  onPlan: (ids: string[]) => void; onSettings: () => void; onOpen: (id: string) => void; onGardens: () => void;
  /** The getting-started checklist, until a plan exists (ADR 0016). */
  starting?: React.ReactNode;
  /** Set when there's no postcode yet: Start here asks for one instead of guessing. */
  postcode?: { value: string; set: (pc: string) => void; looking: boolean };
}) {
  const { picks } = props;
  const { width } = useWindowDimensions();
  const all = [...picks.tree, ...picks.herbs, ...picks.season];
  return (
    <Page
      title="Start here"
      right={(
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Account compact={width < 480} />
          <Pressable onPress={props.onGardens} style={round} accessibilityRole="button" accessibilityLabel="Your gardens"><MapTrifold size={20} color={T.ink} /></Pressable>
          <Pressable onPress={props.onSettings} style={round} accessibilityRole="button" accessibilityLabel="Settings: about us"><GearSix size={20} color={T.ink} /></Pressable>
        </View>
      )}
      footer={<Button label={all.length ? `Plan my garden with these ${all.length}` : 'Plan my garden'} onPress={() => props.onPlan(all.map(r => r.plant.id))} />}
    >
      <Text style={text.muted}>
        {props.skipped ? 'An easy first garden' : 'Picked for your family'} for {props.place}.{' '}
        <Text style={[text.muted, { color: T.green, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={props.onSettings}>Change your answers</Text>
      </Text>
      {props.starting}
      {props.postcode && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Where is your garden?</Text>
          <Text style={text.body}>Add your postcode and we'll show what to plant now, from its own climate.</Text>
          <PostcodeQ postcode={props.postcode.value} setPostcode={props.postcode.set} place={props.postcode.looking ? 'Looking up your climate…' : undefined} />
        </Card>
      )}
      {picks.tree.length > 0 && <Group title="Plant a tree now" note="Trees take years to crop, so they go in first." recs={picks.tree} onOpen={props.onOpen} />}
      {props.renting && <Text style={text.small}>Renting: we've left out trees and anything that goes in the ground for good. Large pots move with you.</Text>}
      {!props.postcode && (
        <>
          <Group title="Easy herbs" note="Cheap to grow, and they cost a lot in shops." recs={picks.herbs} onOpen={props.onOpen} />
          <Group title="This season's food" note="Right for now where you live." recs={picks.season} onOpen={props.onOpen}
            empty="Nothing you eat is in season right now. Herbs and trees are the place to start; we'll suggest food as the season turns." />
        </>
      )}
      {props.family && <FamilyYear {...props.family} />}
      {props.tips.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Tips for your first garden</Text>
          {props.tips.slice(0, 5).map(t => (
            <View key={t.id} style={{ gap: 2 }}>
              <Text style={text.strong}>{t.title}</Text>
              <Text style={text.body}>{t.body}</Text>
            </View>
          ))}
        </Card>
      )}
    </Page>
  );
}

function Group({ title, note, recs, empty, onOpen }: { title: string; note: string; recs: Recommendation[]; empty?: string; onOpen: (id: string) => void }) {
  if (!recs.length && !empty) return null;
  return (
    <Card>
      <View>
        <Text style={text.h2} accessibilityRole="header">{title}</Text>
        <Text style={text.small}>{note}</Text>
      </View>
      {!recs.length && <Text style={text.muted}>{empty}</Text>}
      {recs.map(r => (
        <Pressable key={r.plant.id} onPress={() => onOpen(r.plant.id)} accessibilityRole="button" accessibilityLabel={`${r.why} More about ${r.plant.identity.names.au}.`}
          style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 4 }}>
          <PlantTile plant={toEnginePlant(r.plant)} size={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={text.body}>{r.why}</Text>
            {!r.plant.provenance.verified && <Unverified />}
          </View>
        </Pressable>
      ))}
    </Card>
  );
}
