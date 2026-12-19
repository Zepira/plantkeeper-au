import React from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { ArrowLeft, Check } from 'phosphor-react-native';

import { DESK_MIN_W, SIDEBAR_W } from './Sidebar';
import { F, T, card, go, goText, quiet, quietText, round, text } from './theme';

/*
 * Small shared pieces for the D1 screens (welcome, Start here, settings, your plants, plant detail), in the house
 * style of theme.ts. One header for all of them (studio LEARNINGS L-L6).
 */

/** Readable width: content never stretches edge to edge on a desktop window. */
export const READ_W = 680;

/** The width a screen has beside the dashboard sidebar (the whole window on a phone). */
export const useScreenWidth = () => {
  const { width } = useWindowDimensions();
  return width >= DESK_MIN_W ? width - SIDEBAR_W : width;
};
/** How wide a dashboard page may grow (two columns). */
export const WIDE_W = 1180;

export function Page(props: {
  title?: string; onBack?: () => void; backLabel?: string; right?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode;
  /** On the dashboard, use the width for two columns (see Columns) instead of one readable column. */
  wide?: boolean;
  /** Over the whole page, not scrolled with it (a Confirm). */
  overlay?: React.ReactNode;
}) {
  const width = useScreenWidth();
  const { width: win } = useWindowDimensions();
  const w = props.wide && win >= DESK_MIN_W ? Math.min(WIDE_W, width - 48) : Math.min(READ_W, width - 24);
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <Header title={props.title} onBack={props.onBack} backLabel={props.backLabel} right={props.right} />
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 12, paddingBottom: 48 }}>
        <View style={{ width: w, gap: 16 }}>{props.children}</View>
      </ScrollView>
      {props.footer && (
        <View style={{ alignItems: 'center', borderTopWidth: 1, borderColor: T.hair, backgroundColor: T.card, padding: 12 }}>
          <View style={{ width: w }}>{props.footer}</View>
        </View>
      )}
      {props.overlay}
    </View>
  );
}

/**
 * Two columns on the dashboard (the main one wider), one after the other on a phone. Each column is a stack of cards.
 */
export function Columns({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  const { width } = useWindowDimensions();
  if (width < DESK_MIN_W) return <>{main}{side}</>;
  return (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <View style={{ flex: 1.4, gap: 16, minWidth: 0 }}>{main}</View>
      <View style={{ flex: 1, gap: 16, minWidth: 0 }}>{side}</View>
    </View>
  );
}

export function Header({ title, onBack, backLabel, right }: { title?: string; onBack?: () => void; backLabel?: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: 8 }}>
      {onBack ? (
        <Pressable onPress={onBack} style={round} accessibilityRole="button" accessibilityLabel={backLabel ?? 'Back'}><ArrowLeft size={20} color={T.ink} /></Pressable>
      ) : null}
      <Text style={[text.h2, { flex: 1 }]} numberOfLines={1} accessibilityRole="header">{title ?? ''}</Text>
      {right}
    </View>
  );
}

/** A big tappable answer: one of several (radio) or any of several (multi). */
export function Choice({ label, hint, on, onPress, multi }: { label: string; hint?: string; on: boolean; onPress: () => void; multi?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={multi ? { checked: on } : { selected: on }}
      style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 18,
        backgroundColor: on ? T.goSoft : T.card, borderWidth: 2, borderColor: on ? T.green : T.hair }}>
      <View style={{ flex: 1 }}>
        <Text style={[text.row, on && { fontFamily: F.semi, color: T.green }]}>{label}</Text>
        {hint ? <Text style={text.small}>{hint}</Text> : null}
      </View>
      {on && <Check size={20} color={T.green} weight="bold" />}
    </Pressable>
  );
}

/** A small toggle chip, for long lists (foods). */
export function Chip({ label, on, onPress, sub }: { label: string; on: boolean; onPress: () => void; sub?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={sub ? `${label}, ${sub}` : label}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 999,
        backgroundColor: on ? T.green : T.tile, borderWidth: 1, borderColor: on ? T.green : T.hair }}>
      <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 15, lineHeight: 20, color: on ? T.white : T.ink }}>{label}</Text>
      {sub ? <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink2 }}>{sub}</Text> : null}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[card, { padding: 22, gap: 12 }, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = 'go', disabled, icon }: { label: string; onPress: () => void; kind?: 'go' | 'quiet'; disabled?: boolean; icon?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={[kind === 'go' ? go : quiet, disabled && { backgroundColor: T.hair2 }]}>
      {icon}
      <Text style={[kind === 'go' ? goText : quietText, disabled && { color: T.ink2 }]}>{label}</Text>
    </Pressable>
  );
}

/** "Unverified data" label: every draft says so (CLAUDE.md). */
export function Unverified({ note }: { note?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: T.redSoft }}>
      <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.red }}>Unverified data{note ? ` · ${note}` : ''}</Text>
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={[text.label, { marginTop: 4 }]}>{children}</Text>;
}
