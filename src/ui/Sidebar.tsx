import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Basket, BookOpen, CheckSquare, Gear, House, MapTrifold, Plant as PlantIcon, SignOut, Users } from 'phosphor-react-native';

import type { Tab } from './Tabs';
import { F, T, text } from './theme';

/*
 * The dashboard sidebar for wide screens (the web app on a computer or tablet, 1024 px and up): the four places
 * (Today, Garden, Plan, Learn), the garden you're in, and the rest that a phone keeps behind menus: your gardens,
 * your family's year, settings, your own plants and signing out. Phones keep the bottom tab bar (Tabs.tsx).
 */
export const SIDEBAR_W = 232;
/** Wide enough for the dashboard (sidebar, and side panels in the garden). */
export const DESK_MIN_W = 1024;

export type SideLink = 'gardens' | 'family' | 'settings' | 'plants' | 'shed';

export function Sidebar(props: {
  on: Tab | null; onTab: (t: Tab) => void; onLink: (l: SideLink) => void; link: SideLink | null;
  gardenName?: string; place?: string; badge?: number; onSignOut?: () => void;
}) {
  const item = (key: string, label: string, Icon: typeof PlantIcon, active: boolean, onPress: () => void, badge?: number) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="link" accessibilityState={{ selected: active }}
      accessibilityLabel={badge ? `${label}, ${badge} to do` : label}
      // react-native-web adds `hovered` to the press state on the web.
      style={state => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, borderRadius: 12,
        backgroundColor: active ? T.goSoft : (state as { hovered?: boolean }).hovered ? T.fill : 'transparent',
      })}>
      <Icon size={20} color={active ? T.green : T.ink2} weight={active ? 'fill' : 'regular'} />
      <Text style={{ flex: 1, fontFamily: active ? F.semi : F.medium, fontSize: 15, lineHeight: 20, color: active ? T.green : T.ink }}>{label}</Text>
      {!!badge && (
        <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: T.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: T.white }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
  return (
    <View accessibilityRole="navigation" style={{ width: SIDEBAR_W, borderRightWidth: 1, borderColor: T.hair, backgroundColor: T.card }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 4, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingBottom: 16 }}>
          <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: T.green, alignItems: 'center', justifyContent: 'center' }}>
            <PlantIcon size={22} color={T.white} weight="fill" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 17, lineHeight: 22, color: T.ink }}>PlantKeeper</Text>
            {!!props.gardenName && <Text style={text.small} numberOfLines={1}>{props.gardenName}{props.place ? ` · ${props.place}` : ''}</Text>}
          </View>
        </View>
        {item('today', 'Today', CheckSquare, props.on === 'today' && !props.link, () => props.onTab('today'), props.badge)}
        {item('garden', 'Garden', MapTrifold, props.on === 'garden' && props.link !== 'gardens', () => props.onTab('garden'))}
        {item('plan', 'Plan', PlantIcon, props.on === 'plan' && props.link !== 'family' && props.link !== 'shed', () => props.onTab('plan'))}
        {item('shed', 'Shed', Basket, props.link === 'shed', () => props.onLink('shed'))}
        {item('learn', 'Learn', BookOpen, props.on === 'learn', () => props.onTab('learn'))}
        <View style={{ height: 1, backgroundColor: T.hair, marginVertical: 12 }} />
        {item('gardens', 'Your gardens', House, props.link === 'gardens', () => props.onLink('gardens'))}
        {item('family', 'Your family’s year', Users, props.link === 'family', () => props.onLink('family'))}
        {item('plants', 'Your own plants', PlantIcon, props.link === 'plants', () => props.onLink('plants'))}
        {item('settings', 'Settings', Gear, props.link === 'settings', () => props.onLink('settings'))}
        <View style={{ flex: 1 }} />
        {props.onSignOut && item('signout', 'Sign out', SignOut, false, props.onSignOut)}
      </ScrollView>
    </View>
  );
}
