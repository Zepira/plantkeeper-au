import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { type ISODate, toDay } from '../domain/dates';
import { F, T } from './theme';

/*
 * The month picker under the garden map (wide screens): the next twelve months from this one. The garden is shown as
 * it will be in the month picked (what's in the ground then), and plants picked up go in from then. This month means
 * today; a later month means its first day.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The twelve months from today's: [first day (today for this month), label, year if it's a new one]. */
export function monthsFrom(today: ISODate): { day: ISODate; label: string; year?: number }[] {
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const mm = (m - 1 + i) % 12, yy = y + Math.floor((m - 1 + i) / 12);
    const day = i === 0 ? today : `${yy}-${String(mm + 1).padStart(2, '0')}-01`;
    return { day, label: MONTHS[mm], year: i === 0 || mm === 0 ? yy : undefined };
  });
}

/** Which of the twelve months a day falls in (0 = this month). */
export function monthIndex(today: ISODate, day: ISODate): number {
  const [y0, m0] = today.split('-').map(Number), [y1, m1] = day.split('-').map(Number);
  return Math.max(0, Math.min(11, (y1 - y0) * 12 + (m1 - m0)));
}

/**
 * `short`, when given: plantings each month still needs (seasonPlan.ts monthsShort). A month with any shows an amber
 * dot, so you can see at a glance which months aren't fully planned.
 */
export function MonthBar({ today, value, onChange, short }: { today: ISODate; value: ISODate; onChange: (d: ISODate) => void; short?: number[] }) {
  const months = monthsFrom(today);
  const on = toDay(value) <= toDay(today) ? 0 : monthIndex(today, value);
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Month" style={{ borderTopWidth: 1, borderColor: T.hair, backgroundColor: T.card, paddingVertical: 8, paddingHorizontal: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, alignItems: 'flex-end', flexGrow: 1, justifyContent: 'center' }}>
        {months.map((m, i) => {
          const active = i === on;
          const gap = short?.[i] ?? 0;
          return (
            <Pressable key={m.day} onPress={() => onChange(m.day)} accessibilityRole="tab" accessibilityState={{ selected: active }}
              accessibilityLabel={`${m.label}${m.year ? ` ${m.year}` : ''}${i === 0 ? ', now' : ''}${gap ? `, ${gap} still to plant` : ''}`}
              style={{ alignItems: 'center', minWidth: 52, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: active ? T.green : 'transparent' }}>
              <Text style={{ fontFamily: F.sans, fontSize: 10, lineHeight: 12, color: active ? T.white : T.ink2 }}>{m.year ?? ' '}</Text>
              <Text style={{ fontFamily: active ? F.semi : F.medium, fontSize: 14, lineHeight: 18, color: active ? T.white : T.ink }}>{m.label}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 12 }}>
                {gap > 0 && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: active ? T.white : T.amber }} />}
                <Text style={{ fontFamily: F.sans, fontSize: 10, lineHeight: 12, color: active ? T.white : T.ink2 }}>{i === 0 ? 'now' : gap > 0 ? String(gap) : ' '}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      {short?.some(n => n > 0) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: T.amber }} />
          <Text style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 14, color: T.ink2 }}>Not fully planned yet: the number is how many plantings that month still needs</Text>
        </View>
      )}
    </View>
  );
}
