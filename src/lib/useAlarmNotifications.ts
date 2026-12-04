import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { isAlarmPayload } from './notifications';

/**
 * Notifications already turned into a ringing screen. Module-level so it survives a remount of the root layout.
 * Keyed by identifier + delivery date: the daily alarm reuses one identifier, so tomorrow's tap must still ring.
 */
const handled = new Set<string>();

/** Open the ringing screen once per delivered notification, then clear it so it can't reopen on a later launch. */
function handle(n: Notifications.Notification, clearLast: boolean) {
  const data = n.request.content.data;
  if (!isAlarmPayload(data)) return;
  const key = `${n.request.identifier}:${n.date}`;
  if (handled.has(key)) return;
  handled.add(key);
  router.navigate({ pathname: '/ring', params: { alarmId: data.alarmId, snooze: String(data.snooze) } });
  // Remove it from the notification tray / Notification Center.
  Notifications.dismissNotificationAsync(n.request.identifier).catch(() => {});
  // Forget the cold-start tap so useLastNotificationResponse / getLastNotificationResponse stop returning it.
  if (clearLast) Notifications.clearLastNotificationResponse();
}

/** Alarm notifications → ringing flow (tap on the banner, or delivered while the app is open). */
export function useAlarmNotifications() {
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (lastResponse?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) handle(lastResponse.notification, true);
  }, [lastResponse]);
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((n) => handle(n, false));
    return () => sub.remove();
  }, []);
}
