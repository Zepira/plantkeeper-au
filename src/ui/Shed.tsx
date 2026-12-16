import React, { useState } from 'react';
import { Platform, Pressable, Share, Text, TextInput, View } from 'react-native';
import { CheckSquare, Copy, Square, Trash } from 'phosphor-react-native';

import type { CostEntry } from '../domain/costs';
import type { ISODate } from '../domain/dates';
import type { PlantRecord } from '../domain/schema';
import { type ShedGroup, type ShedItem, shedText } from '../domain/shed';
import { Button, Card, Columns, Page, Unverified } from './kit';
import { F, T, chip, round, text } from './theme';

/** Savings and costs (U7): what was spent and saved, when it pays for itself, and the crops worth the most room. */
export interface Money {
  costs: CostEntry[]; spentAud: number; saved: { low: number; high: number }; toComeAud: number; breakEven: ISODate | null;
  best: { plantId: string; aud: number; perM2: number }[]; records: Record<string, PlantRecord>; today: ISODate;
  onItemCost: (key: string, label: string, aud: number | null) => void; onAdd: (label: string, aud: number) => void; onRemove: (id: string) => void;
}
const DOLLAR = String.fromCharCode(36);
const money = (n: number) => DOLLAR + (n < 100 ? n.toFixed(n % 1 ? 2 : 0) : Math.round(n).toLocaleString('en-AU'));
const parseAud = (t: string) => { const n = Number(t.split(DOLLAR).join('').split(',').join('').trim()); return Number.isFinite(n) && n >= 0 ? n : null; };

/*
 * The Shed (U4): what to get for the garden as planned. Plants and seed by when they go in, pots and mix, stakes and
 * netting. Tick what you have; ticks are kept with your plan. Copy the list (what's not ticked) to take shopping.
 */
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const HEAD: Record<ShedGroup, { title: string; note: string }> = {
  plants: { title: 'Plants and seed', note: 'Everything still to go in over the next year, by when it goes in (or into punnets).' },
  containers: { title: 'Pots and mix', note: 'The pots, grow bags and window boxes on your map, and the mix to fill them.' },
  supports: { title: 'Supports and netting', note: 'For the crops that need them.' },
};

export function Shed({ gardenName, items, got, onToggle, onGarden, money: m }: {
  gardenName: string; items: ShedItem[]; got: string[]; onToggle: (key: string) => void; onGarden: () => void; money?: Money;
}) {
  const gotSet = new Set(got);
  const [copied, setCopied] = useState(false);
  const left = items.filter(i => !gotSet.has(i.key)).length;
  const copy = async () => {
    const message = `Shopping for ${gardenName}\n\n${shedText(items, gotSet)}`;
    const clip = Platform.OS === 'web' ? (globalThis.navigator as Navigator | undefined)?.clipboard : undefined;
    if (clip) { await clip.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2500); } else await Share.share({ message });
  };
  const group = (g: ShedGroup) => {
    const rows = items.filter(i => i.group === g);
    if (!rows.length) return null;
    return (
      <Card key={g}>
        <Text style={text.h2} accessibilityRole="header">{HEAD[g].title}</Text>
        <Text style={text.small}>{HEAD[g].note}</Text>
        <View style={{ gap: 2 }}>
          {rows.map(i => {
            const on = gotSet.has(i.key);
            return (
              <View key={i.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable onPress={() => onToggle(i.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
                  accessibilityLabel={`${i.title}${i.getBy ? `, by ${short(i.getBy)}` : ''}${on ? ', got it' : ''}`}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 44, paddingVertical: 8 }}>
                  {on ? <CheckSquare size={22} color={T.green} weight="fill" /> : <Square size={22} color={T.ink2} />}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[text.body, on && { color: T.ink2, textDecorationLine: 'line-through' }]}>{i.title}</Text>
                    {(i.getBy || i.detail) && (
                      <Text style={text.small}>{[i.getBy ? `By ${short(i.getBy)}` : '', i.detail ?? ''].filter(Boolean).join(' · ')}</Text>
                    )}
                  </View>
                </Pressable>
                {/* Outside the row's tap area, so typing a cost doesn't untick it. */}
                {on && m && <ItemCost key={`${i.key}-${m.costs.find(c => c.key === i.key)?.aud ?? ''}`} value={m.costs.find(c => c.key === i.key)?.aud} label={i.title}
                  onSet={aud => m.onItemCost(i.key, i.title, aud)} />}
              </View>
            );
          })}
        </View>
      </Card>
    );
  };
  return (
    <Page title="Shed" wide
      right={items.length ? (
        <Pressable onPress={copy} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.card }]}>
          <Copy size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.green }}>{copied ? 'Copied' : 'Copy the list'}</Text>
        </Pressable>
      ) : undefined}>
      <Text style={text.muted}>
        {items.length ? `${left} of ${items.length} still to get for ${gardenName}. Tick what you already have.` : `Nothing to get yet for ${gardenName}.`}
      </Text>
      {!items.length ? (
        <Card>
          <Text style={text.h2}>Plan your garden first</Text>
          <Text style={text.body}>Draw your beds and pots and put plants in them: what to buy shows up here, with when you need it.</Text>
          <Pressable onPress={onGarden} accessibilityRole="button" style={[chip, { height: 44, alignSelf: 'flex-start', paddingHorizontal: 16, backgroundColor: T.green }]}>
            <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Open the garden</Text>
          </Pressable>
        </Card>
      ) : (
        <Columns main={group('plants')} side={<>{m && <Savings m={m} />}{group('containers')}{group('supports')}<Unverified note="amounts come from draft plant details and your map" /></>} />
      )}
    </Page>
  );
}

/** What a ticked item cost: a small dollar field beside it. */
function ItemCost({ value, label, onSet }: { value?: number; label: string; onSet: (aud: number | null) => void }) {
  const [t, setT] = useState(value != null ? String(value) : '');
  const commit = () => { const n = t.trim() ? parseAud(t) : null; if (n !== (value ?? null)) onSet(n); };
  return (
    <TextInput value={t} onChangeText={setT} onBlur={commit} onSubmitEditing={commit} placeholder="Cost" keyboardType="decimal-pad"
      accessibilityLabel={`What ${label} cost`} placeholderTextColor={T.placeholder}
      style={{ width: 84, height: 36, borderRadius: 10, borderWidth: 1, borderColor: T.hair, paddingHorizontal: 8, fontFamily: F.sans, fontSize: 15, color: T.ink, backgroundColor: T.card }} />
  );
}

function Savings({ m }: { m: Money }) {
  const [label, setLabel] = useState('');
  const [aud, setAud] = useState('');
  const savedMid = (m.saved.low + m.saved.high) / 2;
  const own = m.costs.filter(c => !c.key);
  const add = () => { const n = parseAud(aud); if (label.trim() && n != null && n > 0) { m.onAdd(label.trim(), n); setLabel(''); setAud(''); } };
  const even = m.breakEven;
  const when = even ? new Date(`${even}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '';
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">Costs and savings</Text>
      <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
        <View><Text style={text.label}>Spent</Text><Text style={[text.h2, { color: T.ink }]}>{money(m.spentAud)}</Text></View>
        <View><Text style={text.label}>Picked so far</Text><Text style={[text.h2, { color: T.green }]}>{money(savedMid)}</Text></View>
        <View><Text style={text.label}>Still to come</Text><Text style={[text.h2, { color: T.green }]}>{money(m.toComeAud)}</Text></View>
      </View>
      <Text style={text.body}>
        {m.spentAud === 0 ? 'Add what things cost (beside each ticked item, or below) to see when the garden pays for itself.'
          : even === null ? 'It won’t pay for itself in the next year at this rate. Long-lived crops such as fruit trees and asparagus pay back over years.'
            : even <= m.today ? 'It has already paid for itself.'
              : `It should pay for itself around ${when}.`}
      </Text>
      {m.best.length > 0 && (
        <View style={{ gap: 4 }}>
          <Text style={text.label}>Best value for the room</Text>
          {m.best.slice(0, 5).map(b => (
            <Text key={b.plantId} style={text.body}>{m.records[b.plantId]?.identity.names.au ?? b.plantId}: about {money(b.perM2)} a m² ({money(b.aud)} to come)</Text>
          ))}
        </View>
      )}
      <Text style={text.label}>Other costs</Text>
      {own.map(c => (
        <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[text.body, { flex: 1 }]}>{c.label}</Text>
          <Text style={text.strong}>{money(c.aud)}</Text>
          <Pressable onPress={() => m.onRemove(c.id)} accessibilityRole="button" accessibilityLabel={`Remove ${c.label}`} style={[round, { width: 36, height: 36 }]}><Trash size={16} color={T.ink} /></Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput value={label} onChangeText={setLabel} placeholder="What (e.g. hose fittings)" accessibilityLabel="What it was" placeholderTextColor={T.placeholder}
          style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: T.hair, paddingHorizontal: 10, fontFamily: F.sans, fontSize: 15, color: T.ink }} />
        <TextInput value={aud} onChangeText={setAud} onSubmitEditing={add} placeholder="Cost" keyboardType="decimal-pad" accessibilityLabel="What it cost" placeholderTextColor={T.placeholder}
          style={{ width: 80, height: 44, borderRadius: 12, borderWidth: 1, borderColor: T.hair, paddingHorizontal: 10, fontFamily: F.sans, fontSize: 15, color: T.ink }} />
      </View>
      <Button kind="quiet" label="Add the cost" onPress={add} />
      <Text style={text.small}>Values use the prices you pay where you've set them, otherwise rough shop prices, and draft yield figures.</Text>
    </Card>
  );
}
