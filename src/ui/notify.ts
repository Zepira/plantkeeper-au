import { DEFAULT_PREFS, type Reminder, type ReminderPrefs } from '../domain/reminders';

/*
 * Job reminders (G6, ADR 0018). The web has none (no notifications without a server): this file is the web's no-op.
 * Metro picks notify.native.ts on iOS and Android, where the phone schedules local notifications itself.
 */
export const remindersAvailable = false;
export const loadPrefs = async (): Promise<ReminderPrefs> => DEFAULT_PREFS;
export const savePrefs = async (_p: ReminderPrefs): Promise<void> => undefined;
/** Asks to show notifications; false when the person said no (or can't be asked again). */
export const askPermission = async (): Promise<boolean> => false;
/** Replaces every scheduled reminder with these. */
export const schedule = async (_rs: Reminder[]): Promise<void> => undefined;
/** Calls back when the person opens the app from a reminder (now, or the one it was started from). */
export const onOpened = (_cb: () => void): (() => void) => () => undefined;
