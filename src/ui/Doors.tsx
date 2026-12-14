import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Carrot, MapTrifold } from 'phosphor-react-native';

import { Button, Page } from './kit';
import { T, card, text, tileIcon } from './theme';

/*
 * The two doors (UX-PLAN §5a), after the welcome questions: start from the space you have (Map my garden) or from the
 * food you want (Tell me what I need). Either way works, and the other is always there later.
 */
export function Doors({ onMap, onNeed, onLater }: { onMap: () => void; onNeed: () => void; onLater: () => void }) {
  const door = (title: string, line: string, Icon: typeof Carrot, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}: ${line}`}
      style={[card, { padding: 22, flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
      <View style={tileIcon}><Icon size={30} color={T.green} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={text.h2}>{title}</Text>
        <Text style={text.body}>{line}</Text>
      </View>
    </Pressable>
  );
  return (
    <Page title="Where to start">
      <Text style={text.serif} accessibilityRole="header">How would you like to start?</Text>
      <Text style={text.muted}>Either way works, and you can do the other later.</Text>
      {door('Map my garden', 'I have beds or a space to plan. Draw it, trace a plan or find it on an aerial photo.', MapTrifold, onMap)}
      {door('Tell me what I need', 'I know what I want to eat. Work out the pots and beds, and build the garden for me.', Carrot, onNeed)}
      <Button kind="quiet" label="Not yet: show me what to plant first" onPress={onLater} />
    </Page>
  );
}
