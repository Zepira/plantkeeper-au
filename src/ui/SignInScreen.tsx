import React from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { SignIn } from './Account';
import { READ_W } from './kit';
import { T, card, text } from './theme';
import { Logo } from './icons';

/*
 * The first screen (ADR 0002): sign in before any questions, so every answer, price and plant is saved to the
 * account from the start and is there on any device.
 */
export function SignInScreen({ notice }: { notice?: string }) {
  const { width } = useWindowDimensions();
  const w = Math.min(READ_W, width - 24);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: T.paper }} contentContainerStyle={{ alignItems: 'center', padding: 12, paddingTop: 48, paddingBottom: 48 }}>
      <View style={{ width: w, gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Logo size={96} />
          <Text style={text.title} accessibilityRole="header">PlantKeeper</Text>
          <Text style={[text.muted, { textAlign: 'center' }]}>Grow food your family eats, planned for your postcode.</Text>
        </View>
        {notice ? <View style={[card, { gap: 6 }]}><Text style={text.body}>{notice}</Text></View> : null}
        <View style={[card, { gap: 16 }]}>
          <Text style={text.serif}>Sign in to start</Text>
          <SignIn intro="Your answers, plants and plan are saved to your account, so they're there on any device. We use your email only to sign you in." />
        </View>
        <Text style={[text.small, { textAlign: 'center' }]}>No ads, no tracking.</Text>
      </View>
    </ScrollView>
  );
}
