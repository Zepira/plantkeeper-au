import React, { useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { CheckSquare, Copy, Square } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import { type ShedGroup, type ShedItem, shedText } from '../domain/shed';
import { Card, Columns, Page, Unverified } from './kit';
import { F, T, chip, text } from './theme';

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

export function Shed({ gardenName, items, got, onToggle, onGarden }: {
  gardenName: string; items: ShedItem[]; got: string[]; onToggle: (key: string) => void; onGarden: () => void;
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
              <Pressable key={i.key} onPress={() => onToggle(i.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
                accessibilityLabel={`${i.title}${i.getBy ? `, by ${short(i.getBy)}` : ''}${on ? ', got it' : ''}`}
                style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 44, paddingVertical: 8 }}>
                {on ? <CheckSquare size={22} color={T.green} weight="fill" /> : <Square size={22} color={T.ink2} />}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[text.body, on && { color: T.ink2, textDecorationLine: 'line-through' }]}>{i.title}</Text>
                  {(i.getBy || i.detail) && (
                    <Text style={text.small}>{[i.getBy ? `By ${short(i.getBy)}` : '', i.detail ?? ''].filter(Boolean).join(' · ')}</Text>
                  )}
                </View>
              </Pressable>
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
        <Columns main={group('plants')} side={<>{group('containers')}{group('supports')}<Unverified note="amounts come from draft plant details and your map" /></>} />
      )}
    </Page>
  );
}
