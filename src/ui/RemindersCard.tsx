import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { type ReminderPrefs, REMINDER_HOURS, hourWords } from '../domain/reminders';
import { Card, Chip, Choice } from './kit';
import { askPermission } from './notify';
import { T, text } from './theme';
import { shortDate } from './util';

/** Job reminders on the phone (G6, ADR 0018): on or off, and when. Changes apply at once, not on Save. */
export function RemindersCard({ prefs, onChange, lastDay }: { prefs: ReminderPrefs; onChange: (p: ReminderPrefs) => void; lastDay?: string }) {
  const [denied, setDenied] = useState(false);
  const turn = async (on: boolean) => {
    if (!on) { onChange({ ...prefs, on }); return; }
    const ok = await askPermission();
    setDenied(!ok);
    if (ok) onChange({ ...prefs, on });
  };
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">Reminders</Text>
      <Text style={text.small}>A note on the days your garden has jobs: deadheading, pruning, watering and the rest. Set on this phone only.</Text>
      <Choice label="Remind me about garden jobs" hint={prefs.on ? `At ${hourWords(prefs.hour)} on days with jobs` : 'Off'} on={prefs.on} multi onPress={() => { turn(!prefs.on).catch(() => setDenied(true)); }} />
      {denied && <Text style={[text.small, { color: T.red }]}>Notifications are off for PlantKeeper. Turn them on in your phone's Settings, then try again.</Text>}
      {prefs.on && (
        <>
          <Text style={text.label}>What time?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {REMINDER_HOURS.map(h => <Chip key={h} label={hourWords(h)} on={prefs.hour === h} onPress={() => onChange({ ...prefs, hour: h })} />)}
          </View>
          <Text style={text.small}>{lastDay ? `Set up to ${shortDate(new Date(`${lastDay}T00:00:00`))}. Opening the app sets up the weeks after.` : 'No jobs in the next four weeks, so nothing to remind you of yet.'}</Text>
        </>
      )}
    </Card>
  );
}
