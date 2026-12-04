import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getPermissionState, type PermInfo } from './notifications';

/** Live notification permission. Re-checks when the app returns to the foreground (e.g. back from Settings). */
export function useNotificationPermission() {
  const [perm, setPerm] = useState<PermInfo>({ state: 'unsupported', canAskAgain: false });
  const refresh = useCallback(() => getPermissionState().then(setPerm).catch(() => {}), []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);
  return { ...perm, refresh };
}
