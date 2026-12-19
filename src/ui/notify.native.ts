import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DEFAULT_PREFS, type Reminder, type ReminderPrefs } from '../domain/reminders';

/*
 * Job reminders on iOS and Android (G6, ADR 0018): local notifications, scheduled by the phone from its job list and
 * replaced whenever the app opens or the jobs change. Studio LEARNINGS L-N6: the Android channel names no sound (the
 * system one); iOS holds 64 pending, so remindersFor() plans at most 60, soonest first. No buttons on them, so no
 * background task (L-N5): a tap opens the app on Home.
 */
export const remindersAvailable = true;

const PREFS_KEY = 'plantkeeper-au-reminders';
const CHANNEL = 'jobs';

// Shown while the app is open too, quietly.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function loadPrefs(): Promise<ReminderPrefs> {
  try { const v = await AsyncStorage.getItem(PREFS_KEY); return v ? { ...DEFAULT_PREFS, ...(JSON.parse(v) as ReminderPrefs) } : DEFAULT_PREFS; } catch { return DEFAULT_PREFS; }
}
export const savePrefs = (p: ReminderPrefs): Promise<void> => AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p));

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- exported through a types file the import plugin doesn't follow; tsc checks it
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Garden jobs', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function schedule(rs: Reminder[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!rs.length || !(await Notifications.getPermissionsAsync()).granted) return;
  for (const r of rs) {
    const [y, m, d] = r.day.split('-').map(Number);
    const date = new Date(y, m - 1, d, r.hour, 0, 0);
    if (date.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, data: { open: 'today' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

export function onOpened(cb: () => void): () => void {
  if (Notifications.getLastNotificationResponse()) { Notifications.clearLastNotificationResponse(); cb(); }
  const sub = Notifications.addNotificationResponseReceivedListener(() => cb());
  return () => sub.remove();
}
