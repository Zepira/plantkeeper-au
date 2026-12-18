import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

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
