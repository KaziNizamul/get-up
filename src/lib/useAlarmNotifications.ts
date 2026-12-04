import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { isAlarmPayload } from './notifications';

function openRing(data: unknown) {
  if (!isAlarmPayload(data)) return;
  router.navigate({ pathname: '/ring', params: { alarmId: data.alarmId, snooze: String(data.snooze) } });
}

/** Alarm notifications → ringing flow (tap on the banner, or delivered while the app is open). */
export function useAlarmNotifications() {
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (lastResponse?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
      openRing(lastResponse.notification.request.content.data);
    }
  }, [lastResponse]);
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((n) => openRing(n.request.content.data));
    return () => sub.remove();
  }, []);
}
