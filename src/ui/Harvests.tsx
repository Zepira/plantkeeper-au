import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Basket, Trash } from 'phosphor-react-native';

import { FEEDBACK, type Feedback } from '../domain/consumption';
import type { ISODate } from '../domain/dates';
import { type HarvestSummary, rangeWords, weightWords } from '../domain/harvests';
import type { Planting } from '../domain/plantings';
import type { PlantRecord } from '../domain/schema';
import { PlantGlyph } from './icons';
import { Card, Page, Unverified } from './kit';
import { type HarvestInfo, QuickLog, harvestLine } from './QuickLog';
import { F, T, chip, text } from './theme';

/*
 * Harvests (M5): what you've picked in the last 12 months against what your plantings should give, by crop, as a
 * range (PLAN §6 honesty rules: always a range, beginners see the low end, never a promise). Log a harvest for
 * anything in the ground, and remove a mistaken entry.
 */

const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function Harvests(props: {
  gardenName: string; summary: HarvestSummary; records: Record<string, PlantRecord>; beginner: boolean;
  /** Plantings in the ground now, with a label ("Tomato, raised bed"), for logging. */
  growing: { planting: Planting; label: string; info: HarvestInfo }[];
  onLog: (plantingId: string, grams: number) => string | null; onDelete: (id: string) => void; onBack: () => void;
  /** Season-end check (M6, model step 9): finished plantings to ask about, and recording an answer. */
  asks?: { plantingId: string; foodId: string }[]; onFeedback?: (foodId: string, plantingId: string, answer: Feedback) => void;
}) {
  const s = props.summary;
  const nameOf = (id: string) => props.records[id]?.identity.names.au ?? id;
  const withYield = s.crops.filter(c => c.forecast);
  const expected = withYield.reduce((a, c) => ({ low: a.low + c.forecast!.low, high: a.high + c.forecast!.high }), { low: 0, high: 0 });
  const [pick, setPick] = useState<string | null>(null);
  const chosen = props.growing.find(g => g.planting.id === pick);
  return (
    <Page title="Harvests" onBack={props.onBack} backLabel="Today">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Basket size={22} color={T.green} /><Text style={text.h2}>{props.gardenName}</Text></View>
        <Text style={text.serif}>{s.total ? `${weightWords(s.total)} picked` : 'Nothing picked yet'}</Text>
        <Text style={text.muted}>
          In the last 12 months.
          {withYield.length ? ` This season's plantings should give ${props.beginner ? `at least ${weightWords(expected.low)}` : rangeWords(expected.low, expected.high)} of the crops we have figures for.` : ''}
        </Text>
        <Unverified note="yield figures are drafts; your harvests tune them" />
      </Card>

      {props.asks && props.asks.length > 0 && props.onFeedback && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">How did we do?</Text>
          <Text style={text.small}>A picking season is over. Was our estimate of how much your family eats right? Your answer tunes Feed my family.</Text>
          {props.asks.slice(0, 3).map(a => (
            <View key={a.plantingId} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: T.hair }}>
              <Text style={text.strong}>{nameOf(a.foodId)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {FEEDBACK.map(f => (
                  <Pressable key={f} onPress={() => props.onFeedback!(a.foodId, a.plantingId, f)} accessibilityRole="button"
                    accessibilityLabel={`${nameOf(a.foodId)}: our estimate was ${f}`} style={[chip, { height: 36 }]}>
                    <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>{f === 'too much' ? 'Too much' : f === 'about right' ? 'About right' : 'Not enough'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </Card>
      )}

      {props.growing.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Log a harvest</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {props.growing.map(g => (
              <Pressable key={g.planting.id} onPress={() => setPick(g.planting.id === pick ? null : g.planting.id)} accessibilityRole="radio"
                accessibilityState={{ selected: g.planting.id === pick }} style={[chip, { height: 38 }, g.planting.id === pick && { backgroundColor: T.green }]}>
                <PlantGlyph id={g.planting.plantId} variantOf={props.records[g.planting.plantId]?.identity.variantOf} size={14}
                  color={g.planting.id === pick ? T.white : props.records[g.planting.plantId]?.identity.colour ?? T.green} />
                <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: g.planting.id === pick ? T.white : T.ink }}>{g.label}</Text>
              </Pressable>
            ))}
          </View>
          {chosen && (
            <View style={{ gap: 6 }}>
              <Text style={text.small}>{harvestLine(chosen.info, props.beginner)}</Text>
              <QuickLog key={chosen.planting.id} label={chosen.label} onLog={g => props.onLog(chosen.planting.id, g)} />
            </View>
          )}
        </Card>
      )}

      <Card>
        <Text style={text.h2} accessibilityRole="header">By crop</Text>
        {!s.crops.length && <Text style={text.body}>Plants you pick from show up here, with what they should give.</Text>}
        {s.crops.map(c => {
          const r = props.records[c.plantId];
          const share = c.forecast && c.forecast.high ? Math.min(1, c.logged / c.forecast.high) : 0;
          return (
            <View key={c.plantId} style={{ gap: 4, paddingVertical: 8, borderTopWidth: 1, borderColor: T.hair }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <PlantGlyph id={c.plantId} variantOf={r?.identity.variantOf} size={18} color={r?.identity.colour ?? T.green} />
                <Text style={[text.strong, { flex: 1 }]}>{nameOf(c.plantId)}</Text>
                <Text style={text.strong}>{c.logged ? weightWords(c.logged) : '–'}</Text>
              </View>
              {c.forecast ? (
                <>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: T.tile, overflow: 'hidden' }}>
                    <View style={{ width: `${share * 100}%`, height: 6, backgroundColor: r?.identity.colour ?? T.green }} />
                  </View>
                  <Text style={text.small}>
                    Expected {props.beginner ? `at least ${weightWords(c.forecast.low)}` : rangeWords(c.forecast.low, c.forecast.high)} from {c.plantings} planting{c.plantings === 1 ? '' : 's'}.
                    {c.calibration ? ` Adjusted to your harvests (${c.calibration.seasons} season${c.calibration.seasons === 1 ? '' : 's'}).` : ''}
                  </Text>
                </>
              ) : (
                <Text style={text.small}>No yield figure for {nameOf(c.plantId).toLowerCase()} yet, so no forecast. Your harvests still count.</Text>
              )}
            </View>
          );
        })}
      </Card>

      {s.recent.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Recent</Text>
          {s.recent.map(e => (
            <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={[text.small, { width: 56 }]}>{short(e.date)}</Text>
              <Text style={[text.body, { flex: 1 }]}>{nameOf(e.plantId)}: {weightWords(e.grams)}{e.note ? ` · ${e.note}` : ''}</Text>
              <Pressable onPress={() => props.onDelete(e.id)} accessibilityRole="button" accessibilityLabel={`Remove ${weightWords(e.grams)} of ${nameOf(e.plantId)} on ${short(e.date)}`}
                style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <Trash size={16} color={T.ink2} />
              </Pressable>
            </View>
          ))}
        </Card>
      )}
    </Page>
  );
}
