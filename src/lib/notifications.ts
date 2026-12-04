/**
 * Alarm scheduling STUB built on local notifications (expo-notifications).
 *
 * Limits (see README "Real alarms later"): a local notification plays at most ~30 s of sound,
 * respects the mute switch and Focus, and cannot launch the app full-screen. A real alarm needs
 * AlarmKit (iOS 26+) in a development build.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { TONE_SCRIPT } from './copy';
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

export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return req.granted;
}

export async function cancelIds(ids: string[]) {
  if (!supported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

/** Daily local notification at the wake time. Returns the new notification ids. */
export async function scheduleAlarm(alarm: Alarm): Promise<string[]> {
  if (!supported) return [];
  await cancelIds(alarm.notificationIds);
  if (!alarm.enabled) return [];
  if (!(await ensurePermission())) return [];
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
  return [id];
}

/** One-shot snooze notification, SNOOZE_MINUTES from now (or `seconds` for dev testing). */
export async function scheduleSnooze(alarm: Alarm, snooze: number, seconds = SNOOZE_MINUTES * 60): Promise<string | null> {
  if (!supported) return null;
  if (!(await ensurePermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: snooze >= 3 ? `${alarm.label.toUpperCase()}. IS. CALLING.` : `${alarm.label} is calling again`,
      body: snooze >= 3 ? 'THREE SNOOZES?? GET. UP. NOW!' : snooze === 2 ? TONE_SCRIPT.firm : 'Five minutes already…',
      sound: 'default',
      interruptionLevel: 'timeSensitive',
      data: { kind: 'getup-alarm', alarmId: alarm.id, snooze } satisfies AlarmPayload,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)) },
  });
}
