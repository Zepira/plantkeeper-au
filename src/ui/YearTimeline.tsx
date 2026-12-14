import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { type ISODate, toDay } from '../domain/dates';
import { type Area, KIND_WORD } from '../domain/gardenMap';
import type { Bar, Gap } from '../domain/yearPlan';
import { monthsFrom } from './MonthBar';
import { F, T, text } from './theme';

/*
 * The garden's year (Y2): each bed and pot as a row across the next twelve months, each crop as a bar from going in
 * to coming out, crops that overlap in time one above the other, and the stretches a bed is empty as "Free" blocks to
 * fill. Tap a bar or a gap for what you can do with it; tap a month to see the map then.
 */
export interface YearRow { area: Area; bars: Bar[]; gaps: Gap[] }
export type YearPick = { kind: 'bar'; key: string } | { kind: 'gap'; areaId: string; gap: Gap } | null;

const NAME_W = 130, LANE_H = 30, PAD = 6, MIN_W = 480;
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function YearTimeline({ rows, from, to, pick, onPick, onMonth }: {
  rows: YearRow[]; from: ISODate; to: ISODate; pick: YearPick; onPick: (p: YearPick) => void; onMonth: (d: ISODate) => void;
}) {
  const [w, setW] = useState(0);
  const tw = Math.max(MIN_W, w - NAME_W - 16);
  const f = toDay(from), total = Math.max(1, toDay(to) - f);
  const x = (d: ISODate) => ((toDay(d) - f) / total) * tw;
  const months = monthsFrom(from);
  return (
    <View style={{ flex: 1, backgroundColor: T.sage, borderRadius: 24, margin: 12, marginTop: 0, overflow: 'hidden' }} onLayout={e => setW(e.nativeEvent.layout.width)}>
      <ScrollView horizontal contentContainerStyle={{ minWidth: '100%' }}>
        <View style={{ width: NAME_W + tw + 16 }}>
          {/* Months */}
          <View style={{ flexDirection: 'row', height: 40, borderBottomWidth: 1, borderColor: T.sageHair }}>
            <View style={{ width: NAME_W, justifyContent: 'center', paddingLeft: 14 }}><Text style={text.small}>Bed or pot</Text></View>
            <View style={{ width: tw }}>
              {/* This month's label only when there's room before next month's (late in a month, it's a sliver). */}
              {months.filter((m, i) => i > 0 || months.length < 2 || x(months[1].day) >= 44).map(m => (
                <Pressable key={m.day} onPress={() => onMonth(m.day)} accessibilityRole="button" accessibilityLabel={`See the map in ${m.label}${m.year ? ` ${m.year}` : ''}`}
                  style={{ position: 'absolute', left: x(m.day), top: 0, height: 40, justifyContent: 'center', paddingHorizontal: 6 }}>
                  <Text style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: T.ink }}>{m.label}</Text>
                  {!!m.year && <Text style={{ fontFamily: F.sans, fontSize: 10, lineHeight: 12, color: T.ink2 }}>{m.year}</Text>}
                </Pressable>
              ))}
            </View>
          </View>
          <ScrollView style={{ flexGrow: 0 }}>
            {!rows.length && <Text style={[text.small, { padding: 16 }]}>Draw a bed or pot on the map to plan its year.</Text>}
            {rows.map(row => {
              const lanes = Math.max(1, ...row.bars.map(b => b.lane + 1));
              const h = lanes * LANE_H + PAD * 2;
              return (
                <View key={row.area.id} style={{ flexDirection: 'row', height: h, borderBottomWidth: 1, borderColor: T.sageHair }}>
                  <View style={{ width: NAME_W, justifyContent: 'center', paddingHorizontal: 14 }}>
                    <Text style={text.strong} numberOfLines={1}>{row.area.name || KIND_WORD[row.area.kind]}</Text>
                  </View>
                  <View style={{ width: tw }}>
                    {months.map(m => <View key={m.day} style={{ position: 'absolute', left: x(m.day), top: 0, bottom: 0, width: 1, backgroundColor: T.sageHair }} />)}
                    {row.gaps.map(g => {
                      const on = pick?.kind === 'gap' && pick.areaId === row.area.id && pick.gap.start === g.start;
                      const left = x(g.start), width = Math.max(24, x(g.end) - left);
                      return (
                        <Pressable key={`gap-${g.start}`} onPress={() => onPick(on ? null : { kind: 'gap', areaId: row.area.id, gap: g })} accessibilityRole="button"
                          accessibilityLabel={`${row.area.name || KIND_WORD[row.area.kind]} is free ${short(g.start)} to ${short(g.end)}. Fill it.`}
                          style={{ position: 'absolute', left, width, top: PAD, bottom: PAD, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: on ? T.green : T.ink2, backgroundColor: on ? T.goSoft : T.glass45, justifyContent: 'center', paddingHorizontal: 8 }}>
                          {width > 60 && <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 12, lineHeight: 16, color: on ? T.green : T.ink2 }}>+ Free {Math.round(g.days / 30) || '<1'} mo</Text>}
                        </Pressable>
                      );
                    })}
                    {row.bars.map(b => {
                      const on = pick?.kind === 'bar' && pick.key === b.key;
                      const left = x(b.start), width = Math.max(8, x(b.end) - left);
                      const colour = b.record.identity.colour ?? T.plantFallback;
                      return (
                        <Pressable key={b.key} onPress={() => onPick(on ? null : { kind: 'bar', key: b.key })} accessibilityRole="button"
                          accessibilityLabel={`${b.record.identity.names.au}, ${short(b.start)} to ${short(b.end)}`}
                          style={{
                            position: 'absolute', left, width, top: PAD + b.lane * LANE_H, height: LANE_H - 4, justifyContent: 'center', paddingHorizontal: 8,
                            backgroundColor: `${colour}55`, borderColor: on ? T.green : colour, borderWidth: on ? 2.5 : 1.5,
                            borderTopLeftRadius: b.cutStart ? 0 : 8, borderBottomLeftRadius: b.cutStart ? 0 : 8, borderTopRightRadius: b.cutEnd ? 0 : 8, borderBottomRightRadius: b.cutEnd ? 0 : 8,
                          }}>
                          {width > 44 && <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: T.ink }}>{b.record.identity.names.au}{b.count > 1 ? ` ×${b.count}` : ''}</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}
