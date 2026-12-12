import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Plus } from 'phosphor-react-native';

import { QUICK_GRAMS, parseGrams, rangeWords, weightWords } from '../domain/harvests';
import { F, T, chip, text } from './theme';

/*
 * Quick harvest entry (M5, PLAN §3 "quick + 450 g entry from Today or the plant"): one tap on a weight, or type one.
 * `onLog` returns an error message or null.
 */

export interface HarvestInfo {
  logged: number;
  forecast: { low: number; typical: number; high: number } | null;
}

/** "Picked 1.2 kg · expect 4.5–9 kg" (beginners see "at least 4.5 kg"). */
export function harvestLine(info: HarvestInfo, beginner: boolean): string {
  const picked = info.logged ? `Picked ${weightWords(info.logged)}` : 'Nothing logged yet';
  if (!info.forecast) return `${picked} · no yield figure yet`;
  const expect = beginner ? `expect at least ${weightWords(info.forecast.low)}` : `expect ${rangeWords(info.forecast.low, info.forecast.high)}`;
  return `${picked} · ${expect}`;
}

export function QuickLog({ onLog, label }: { onLog: (grams: number) => string | null; label: string }) {
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const log = (g: number | null) => {
    if (g == null) { setMsg({ ok: false, text: 'Type a weight like 450 g or 1.2 kg.' }); return; }
    const e = onLog(g);
    setMsg(e ? { ok: false, text: e } : { ok: true, text: `Logged ${weightWords(g)}.` });
    if (!e) { setOther(''); setOpen(false); }
  };
  const small = { fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink };
  return (
    <View style={{ gap: 6 }}>
      {open ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {QUICK_GRAMS.map(g => (
            <Pressable key={g} onPress={() => log(g)} accessibilityRole="button" accessibilityLabel={`Log ${weightWords(g)} of ${label}`} style={[chip, { height: 36, backgroundColor: T.card }]}>
              <Text style={small}>{weightWords(g)}</Text>
            </Pressable>
          ))}
          <TextInput value={other} onChangeText={setOther} placeholder="Other" accessibilityLabel={`Other weight of ${label}`} placeholderTextColor={T.placeholder}
            onSubmitEditing={() => log(parseGrams(other))} inputMode="decimal"
            style={{ width: 90, height: 36, fontFamily: F.sans, fontSize: 14, color: T.ink, backgroundColor: T.card, borderRadius: 999, paddingHorizontal: 12 }} />
          {other.trim() ? (
            <Pressable onPress={() => log(parseGrams(other))} accessibilityRole="button" style={[chip, { height: 36, backgroundColor: T.green }]}>
              <Text style={[small, { color: T.white }]}>Log</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setOpen(false)} accessibilityRole="button" style={[chip, { height: 36, backgroundColor: 'transparent' }]}>
            <Text style={[small, { color: T.ink2 }]}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => { setOpen(true); setMsg(null); }} accessibilityRole="button" accessibilityLabel={`Log a harvest of ${label}`}
          style={[chip, { height: 36, alignSelf: 'flex-start', backgroundColor: T.card }]}>
          <Plus size={14} color={T.green} /><Text style={[small, { color: T.green }]}>Log a harvest</Text>
        </Pressable>
      )}
      {msg ? <Text style={[text.small, { color: msg.ok ? T.green : T.red }]}>{msg.text}</Text> : null}
    </View>
  );
}
