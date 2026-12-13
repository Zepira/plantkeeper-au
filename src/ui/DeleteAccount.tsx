import React, { useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { Warning } from 'phosphor-react-native';

import { Button, Card, Page } from './kit';
import { F, T, text } from './theme';

/*
 * Delete my account (ADR 0007): everything this app keeps for the person, then their login. App Store and Google Play
 * require it once sign-in is required (ADR 0002). The login is shared with the 2024 PlantKeeper app, so the screen
 * says so plainly before anything is deleted. Firebase only deletes a login soon after signing in, so an older
 * session is asked to sign in again first (and comes straight back here).
 */

export type DeleteState = 'idle' | 'deleting' | 'error';

export function DeleteAccount(props: {
  email: string | null; freshSignIn: boolean; state: DeleteState;
  onDelete: () => void; onSignInAgain: () => void; onBack: () => void;
}) {
  const [typed, setTyped] = useState('');
  const ready = typed.trim().toUpperCase() === 'DELETE';
  return (
    <Page title="Delete my account" onBack={props.state === 'deleting' ? undefined : props.onBack} backLabel="About us">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Warning size={22} color={T.red} /><Text style={text.h2}>This can't be undone</Text>
        </View>
        <Text style={text.body}>Deleting your account removes, for good:</Text>
        <View style={{ gap: 4 }}>
          {['your plan and your answers in About us', 'your gardens, beds and pots, and every plant in them', 'your jobs, journal notes and harvest log', 'plants you added yourself',
            `your sign-in${props.email ? ` (${props.email})` : ''}`].map(s => (
            <Text key={s} style={text.body}>• {s}</Text>
          ))}
        </View>
        <Text style={text.body}>
          <Text style={text.strong}>If you also used the older PlantKeeper app (2024), </Text>
          this ends that sign-in too, because the two apps share it. Anything you kept in the older app isn't deleted here; ask us if you'd like it removed.
        </Text>
      </Card>

      <Card>
        {!props.freshSignIn ? (
          <>
            <Text style={text.body}>For your safety, please sign in again first. You'll come straight back here to finish.</Text>
            <Button label="Sign in again" onPress={props.onSignInAgain} />
          </>
        ) : props.state === 'deleting' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <ActivityIndicator color={T.red} /><Text style={text.body}>Deleting your account…</Text>
          </View>
        ) : (
          <>
            <Text style={text.body}>Type DELETE to confirm.</Text>
            <TextInput value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Type DELETE to confirm" placeholder="DELETE"
              placeholderTextColor={T.placeholder} style={{ fontFamily: F.sans, fontSize: 16, color: T.ink, backgroundColor: T.tile, borderRadius: 12, padding: 12 }} />
            {props.state === 'error' && <Text style={[text.small, { color: T.red }]}>Something went wrong and your account wasn't fully deleted. Check your connection and try again.</Text>}
            <Button label="Delete my account" onPress={props.onDelete} disabled={!ready} />
          </>
        )}
      </Card>
    </Page>
  );
}
