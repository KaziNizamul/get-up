import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { cancelAllAlarmNotifications } from './notifications';
import { deleteAlarmFiles } from './takes';
import type { Alarm, Who } from './types';
import { WHO_LABEL } from './types';

const KEY = 'getup:state:v1';

type Persisted = {
  onboarded: boolean;
  alarms: Alarm[];
  lastComeback: string | null;
};

const EMPTY: Persisted = { onboarded: false, alarms: [], lastComeback: null };

export function newAlarm(who: Who = 'dad'): Alarm {
  return {
    id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    who,
    label: WHO_LABEL[who],
    bedtime: { h: 22, m: 0 },
    wake: { h: 6, m: 30 },
    escalation: ['sweet', 'firm', 'angry'],
    takes: {},
    presetId: 'june',
    presetChosen: false,
    enabled: false,
    configured: false,
    notificationIds: [],
    createdAt: Date.now(),
  };
}

type Ctx = {
  ready: boolean;
  onboarded: boolean;
  alarms: Alarm[];
  lastComeback: string | null;
  getAlarm: (id: string | undefined) => Alarm | undefined;
  upsertAlarm: (alarm: Alarm) => void;
  updateAlarm: (id: string, patch: Partial<Alarm> | ((a: Alarm) => Partial<Alarm>)) => void;
  removeAlarm: (id: string) => void;
  setOnboarded: (v: boolean) => void;
  setLastComeback: (c: string) => void;
  resetAll: () => Promise<void>;
};

const AlarmContext = createContext<Ctx | null>(null);

export function AlarmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...EMPTY, ...(JSON.parse(raw) as Persisted) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const upsertAlarm = useCallback((alarm: Alarm) => {
    setState((s) => {
      const exists = s.alarms.some((a) => a.id === alarm.id);
      return { ...s, alarms: exists ? s.alarms.map((a) => (a.id === alarm.id ? alarm : a)) : [...s.alarms, alarm] };
    });
  }, []);

  const updateAlarm = useCallback<Ctx['updateAlarm']>((id, patch) => {
    setState((s) => ({
      ...s,
      alarms: s.alarms.map((a) => (a.id === id ? { ...a, ...(typeof patch === 'function' ? patch(a) : patch) } : a)),
    }));
  }, []);

  const removeAlarm = useCallback((id: string) => {
    deleteAlarmFiles(id);
    setState((s) => ({ ...s, alarms: s.alarms.filter((a) => a.id !== id) }));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      onboarded: state.onboarded,
      alarms: state.alarms,
      lastComeback: state.lastComeback,
      getAlarm: (id) => (id ? state.alarms.find((a) => a.id === id) : state.alarms[0]),
      upsertAlarm,
      updateAlarm,
      removeAlarm,
      setOnboarded: (v) => setState((s) => ({ ...s, onboarded: v })),
      setLastComeback: (c) => setState((s) => ({ ...s, lastComeback: c })),
      resetAll: async () => {
        await cancelAllAlarmNotifications();
        state.alarms.forEach((a) => deleteAlarmFiles(a.id));
        setState(EMPTY);
      },
    }),
    [ready, state, upsertAlarm, updateAlarm, removeAlarm],
  );

  return <AlarmContext.Provider value={value}>{children}</AlarmContext.Provider>;
}

export function useAlarms() {
  const ctx = useContext(AlarmContext);
  if (!ctx) throw new Error('useAlarms must be used inside <AlarmProvider>');
  return ctx;
}
