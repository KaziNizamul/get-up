/**
 * Alarm scheduling STUB built on local notifications (expo-notifications).
 *
 * Limits (see README "Real alarms later"): a local notification plays at most ~30 s of sound,
 * respects the mute switch and Focus, and cannot launch the app full-screen. A real alarm needs
 * AlarmKit (iOS 26+) in a development build.
 */
import * as Notifications from 'expo-notifications';
import { Alert, Linking, Platform } from 'react-native';

import { snoozeWord, TONE_SCRIPT } from './copy';
import { SNOOZE_MINUTES } from './time';
import type { Alarm } from './types';

const supported = Platform.OS !== 'web';

export type AlarmPayload = { kind: 'getup-alarm'; alarmId: string; snooze: number };

export function isAlarmPayload(d: unknown): d is AlarmPayload {
  return !!d && typeof d === 'object' && (d as AlarmPayload).kind === 'getup-alarm';
}

export function configureNotificationHandler() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export type PermState = 'granted' | 'denied' | 'undetermined' | 'unsupported';
export type PermInfo = { state: PermState; canAskAgain: boolean };

/** Current notification permission, without prompting. 'unsupported' on web (nothing is ever scheduled there). */
export async function getPermissionState(): Promise<PermInfo> {
  if (!supported) return { state: 'unsupported', canAskAgain: false };
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return { state: 'granted', canAskAgain: true };
  return { state: cur.canAskAgain && cur.status === Notifications.PermissionStatus.UNDETERMINED ? 'undetermined' : 'denied', canAskAgain: cur.canAskAgain };
}

/** Asks for permission when iOS still allows it. Returns true if notifications can be delivered. */
export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return req.granted;
}

/** Friendly heads-up when an alarm is on but iOS notifications are off (the alarm can't ring without them). */
export function showNotificationsOffAlert() {
  Alert.alert(
    'Notifications are off',
    'Your alarm is saved, but it can only ring if notifications are allowed. Turn them on in Settings and it will start working again.',
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings().catch(() => {}) },
    ],
  );
}

export async function cancelIds(ids: string[]) {
  if (!supported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

/** Cancel every scheduled alarm/snooze notification and clear delivered ones (used by Reset). */
export async function cancelAllAlarmNotifications() {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  await Notifications.dismissAllNotificationsAsync().catch(() => {});
}

/**
 * Daily local notification at the wake time. Returns the new notification ids, and `blocked: true` when the alarm
 * is on but iOS notification permission is denied (nothing could be scheduled), so callers can warn the user.
 */
export async function scheduleAlarm(alarm: Alarm): Promise<{ ids: string[]; blocked: boolean }> {
  if (!supported) return { ids: [], blocked: false };
  await cancelIds(alarm.notificationIds);
  if (!alarm.enabled) return { ids: [], blocked: false };
  if (!(await ensurePermission())) return { ids: [], blocked: true };
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `${alarm.label} is calling ⏰`,
      body: TONE_SCRIPT.sweet,
      sound: 'default',
      interruptionLevel: 'timeSensitive',
      data: { kind: 'getup-alarm', alarmId: alarm.id, snooze: 0 } satisfies AlarmPayload,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: alarm.wake.h, minute: alarm.wake.m },
  });
  return { ids: [id], blocked: false };
}

/** One-shot snooze notification, SNOOZE_MINUTES from now (or `seconds` for dev testing). */
export async function scheduleSnooze(alarm: Alarm, snooze: number, seconds = SNOOZE_MINUTES * 60): Promise<string | null> {
  if (!supported) return null;
  if (!(await ensurePermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: snooze >= 3 ? `${alarm.label.toUpperCase()}. IS. CALLING.` : `${alarm.label} is calling again`,
      body: snooze >= 3 ? `${snoozeWord(snooze)} SNOOZES?? GET. UP. NOW!` : snooze === 2 ? TONE_SCRIPT.firm : 'Five minutes already…',
      sound: 'default',
      interruptionLevel: 'timeSensitive',
      data: { kind: 'getup-alarm', alarmId: alarm.id, snooze } satisfies AlarmPayload,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)) },
  });
}
