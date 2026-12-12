import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CaretDown, CaretUp } from 'phosphor-react-native';

import type { Estimate } from '../domain/consumption';
import type { FoodGroup } from '../domain/schema';
import { Card } from './kit';
import { GROUP_WORD } from './questions';
import { T, text } from './theme';

/*
 * "Your family's year" (D1 step 11a): roughly how much of each ticked food the household eats in a year, as a range,
 * with a "how we worked this out" sheet. A guide, never dietary advice (docs/CONSUMPTION-MODEL.md).
 */
export interface FamilyYearProps { estimate: Estimate; names: Record<string, string>; people: number }

const kg = (n: number) => (n < 1 ? `${Math.round(n * 1000 / 50) * 50} g` : n < 10 ? `${Math.round(n * 2) / 2} kg` : `${Math.round(n)} kg`);
const range = (r: { low: number; high: number }) => `about ${kg(r.low)}–${kg(r.high)}`;

export function FamilyYear({ estimate, names, people }: FamilyYearProps) {
  const [how, setHow] = useState(false);
  const groups = (Object.keys(GROUP_WORD) as FoodGroup[]).map(g => [g, estimate.foods.filter(f => f.category === g)] as const).filter(([, fs]) => fs.length);
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">Your family's year</Text>
      <Text style={text.small}>
        {estimate.assumedHousehold ? 'Two adults (tell us who\'s at home in Settings)' : `${people} ${people === 1 ? 'person' : 'people'}`}. Roughly how much of each food you eat in a year.
      </Text>
      {!groups.length && <Text style={text.muted}>Tick the foods your family eats (Settings › About us) to see this.</Text>}
      {groups.map(([g, fs]) => (
        <View key={g} style={{ gap: 4 }}>
          <Text style={text.label}>{GROUP_WORD[g]}</Text>
          {fs.sort((a, b) => b.kgPerYear.typical - a.kgPerYear.typical).map(f => (
            <View key={f.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text style={text.body}>{names[f.id] ?? f.id}</Text>
              <Text style={[text.body, { color: T.ink2 }]}>{range(f.kgPerYear)}{f.confidence === 'low' ? ' (rough)' : ''}</Text>
            </View>
          ))}
        </View>
      ))}
      {groups.length > 0 && (
        <Text style={text.small}>The foods you ticked are about {Math.round(estimate.growableShare * 100)}% of the fruit, veg and herbs your family eats.</Text>
      )}
      <Pressable onPress={() => setHow(!how)} accessibilityRole="button" accessibilityState={{ expanded: how }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
        <Text style={[text.label, { color: T.green }]}>How we worked this out</Text>
        {how ? <CaretUp size={14} color={T.green} /> : <CaretDown size={14} color={T.green} />}
      </Pressable>
      {how && (
        <View style={{ gap: 6 }}>
          <Text style={text.body}>We start from how much Australians eat of each food on average (ABS apparent consumption figures, which count what's sold in shops, so we allow for more).</Text>
          <Text style={text.body}>Each person is scaled by the dietary guidelines' serves for their age (a 6-year-old eats less than a teenager), by appetite, and by how often you eat out.</Text>
          <Text style={text.body}>Foods you don't eat move part of their share to the ones you do, and "loads" or "a little" nudge a food up or down without changing your total much.</Text>
          <Text style={text.body}>It's a guide, not dietary advice, and it gets better as you tell us what was too much or not enough.</Text>
        </View>
      )}
    </Card>
  );
}
