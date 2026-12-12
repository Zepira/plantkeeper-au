import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { BookOpen, CheckSquare, MapTrifold, Plant as PlantIcon } from 'phosphor-react-native';

import { F, T } from './theme';

/* The tab bar (PLAN §3 navigation): Today, Garden, Plan (M3) and Learn (M4). Shown on the main screens only. */
export type Tab = 'today' | 'garden' | 'plan' | 'learn';

export function Tabs({ on, go, badge }: { on: Tab | null; go: (t: Tab) => void; badge?: number }) {
  const item = (t: Tab, label: string, Icon: typeof PlantIcon) => {
    const active = on === t;
    return (
      <Pressable key={t} onPress={() => go(t)} accessibilityRole="tab" accessibilityState={{ selected: active }}
        accessibilityLabel={t === 'today' && badge ? `${label}, ${badge} to do` : label}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, gap: 2 }}>
        <View>
          <Icon size={22} color={active ? T.green : T.ink2} weight={active ? 'fill' : 'regular'} />
          {t === 'today' && badge ? (
            <View style={{ position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: T.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: T.white }}>{badge > 99 ? '99+' : badge}</Text>
            </View>
          ) : null}
        </View>
        <Text style={{ fontFamily: active ? F.semi : F.medium, fontSize: 12, lineHeight: 16, color: active ? T.green : T.ink2 }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: T.hair, backgroundColor: T.card }}>
      {item('today', 'Today', CheckSquare)}
      {item('garden', 'Garden', MapTrifold)}
      {item('plan', 'Plan', PlantIcon)}
      {item('learn', 'Learn', BookOpen)}
    </View>
  );
}
