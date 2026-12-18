import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from './kit';
import { T, text } from './theme';

/*
 * The one loading indicator (every screen uses it): a spinner with what's loading in a word or two, centred in the
 * space it's given. It shows after a short wait, so a quick load doesn't flash. To swap in a custom loading animation
 * later, change only `LoadingMark` below; every screen picks it up.
 */

/** Wait this long before showing anything, so loads quicker than this don't flash a spinner. */
export const LOADING_DELAY_MS = 150;

/** The animation itself. Replace this to change the loader everywhere (also used alone beside a search box). */
export function LoadingMark({ small }: { small?: boolean }) {
  return <ActivityIndicator size={small ? 'small' : 'large'} color={T.green} />;
}

export function Loading(props: {
  /** What's loading, shown under the mark ("Loading your garden…"). Leave out before the fonts have loaded. */
  label?: string;
  /** Inline in a card or panel instead of filling the screen. */
  inline?: boolean;
  /** Fill the whole window on the paper background (the first load, before the app's frame exists). */
  full?: boolean;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), LOADING_DELAY_MS);
    return () => clearTimeout(t);
  }, []);
  const name = props.label ?? 'Loading';
  return (
    <View
      accessibilityRole="progressbar" accessibilityLabel={name} accessibilityLiveRegion="polite"
      style={props.inline
        ? { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }
        : { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, ...(props.full ? { backgroundColor: T.paper } : null) }}
    >
      {shown && (
        <>
          <LoadingMark small={props.inline} />
          {props.label ? <Text style={props.inline ? text.muted : text.label}>{props.label}</Text> : null}
        </>
      )}
    </View>
  );
}

/** A long-job card stays up at least this long, so a quick job doesn't flash it. */
export const WORKING_MIN_MS = 700;
/** Wait out the rest of WORKING_MIN_MS since `started` (Date.now()). */
export const holdSince = (started: number) => new Promise<void>(done => setTimeout(done, Math.max(0, WORKING_MIN_MS - (Date.now() - started))));

/** Start the clock for a long-job card; call what it returns to wait out the rest of WORKING_MIN_MS. */
export function workingClock(): () => Promise<void> {
  const started = Date.now();
  return () => holdSince(started);
}

/** Let the screen paint (the overlay, its next step) before the next piece of heavy, synchronous work. */
export const nextPaint = () => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done, 0)));

export interface WorkingState {
  title: string;
  /** What it's doing now ("Fitting in summer…"). */
  detail?: string;
  /** Steps done so far, and how many in all, for the progress bar. */
  step?: number;
  of?: number;
}

/**
 * A longer job (Plan my year, Fill my garden): a card over the page with the loading mark, what it's doing, a
 * progress bar when it has steps, and a line saying it can take a while. It blocks taps on the page underneath.
 */
export function Working({ state }: { state: WorkingState }) {
  const steps = state.of && state.of > 1 ? state.of : null;
  const done = Math.min(steps ?? 0, state.step ?? 0);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: T.scrim, alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 50 }}>
      <View accessibilityRole="progressbar" accessibilityLabel={state.title} accessibilityLiveRegion="polite"
        accessibilityValue={steps ? { min: 0, max: steps, now: done } : undefined}
        style={{ width: '100%', maxWidth: 400, backgroundColor: T.card, borderRadius: 24, padding: 24, gap: 12, alignItems: 'center' }}>
        <LoadingMark />
        <Text style={[text.h2, { textAlign: 'center' }]}>{state.title}</Text>
        {state.detail ? <Text style={[text.body, { textAlign: 'center' }]}>{state.detail}</Text> : null}
        {steps && (
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: T.hair, overflow: 'hidden' }}>
              <View style={{ width: `${(done / steps) * 100}%`, height: 6, borderRadius: 3, backgroundColor: T.green }} />
            </View>
            <Text style={[text.small, { textAlign: 'center' }]}>{done} of {steps} done</Text>
          </View>
        )}
        <Text style={[text.small, { textAlign: 'center' }]}>This can take a little while: we try every crop in every bed. Keep this page open.</Text>
      </View>
    </View>
  );
}

/** A question before something big (Plan my year redoing the plan): a card over the page with a go and a cancel. */
export function Confirm({ title, children, go, onGo, onCancel, cancel = 'Cancel', alt }: { title: string; children: string; go: string; onGo: () => void; onCancel: () => void; cancel?: string; alt?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: T.scrim, alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 50 }}>
      <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 420, backgroundColor: T.card, borderRadius: 24, padding: 24, gap: 12 }}>
        <Text style={text.h2}>{title}</Text>
        <Text style={text.body}>{children}</Text>
        <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button label={cancel} kind="quiet" onPress={onCancel} />
          {alt && <Button label={alt.label} kind="quiet" onPress={alt.onPress} />}
          <Button label={go} onPress={onGo} />
        </View>
      </View>
    </View>
  );
}
