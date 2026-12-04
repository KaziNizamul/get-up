import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dots } from '@/components/Backgrounds';
import { Card, Chip, NeoButton } from '@/components/Neo';
import { ParentAvatar } from '@/components/ParentAvatar';
import { Sticker } from '@/components/Sticker';
import { cancelIds, ensurePermission, scheduleAlarm, scheduleSnooze, showNotificationsOffAlert } from '@/lib/notifications';
import { presetById } from '@/lib/presets';
import { useAlarms } from '@/lib/store';
import { C, F, hardShadow } from '@/lib/theme';
import { clockText, to12 } from '@/lib/time';
import { TONES, type Alarm } from '@/lib/types';
import { useNotificationPermission } from '@/lib/useNotificationPermission';
import { SHOW_DEV } from '@/lib/e2e';

function voiceSummary(a: Alarm) {
  const rec = TONES.filter((t) => a.takes[t]).length;
  const p = presetById(a.presetId).name;
  if (rec === 3) return 'Recorded voice · 3 takes';
  if (rec === 0) return `Preset voice · ${p}`;
  return `${rec} recorded · rest ${p} (preset)`;
}

function AlarmCard({ a }: { a: Alarm }) {
  const { updateAlarm, removeAlarm } = useAlarms();
  const w = to12(a.wake);
  const b = to12(a.bedtime);

  const perm = useNotificationPermission();
  const warn = a.enabled && (perm.state === 'denied' || perm.state === 'undetermined');

  const toggle = async (on: boolean) => {
    const next = { ...a, enabled: on };
    let ids: string[] = [];
    if (on) {
      const r = await scheduleAlarm(next).catch(() => ({ ids: [] as string[], blocked: false }));
      ids = r.ids;
      if (r.blocked) showNotificationsOffAlert();
    } else {
      await cancelIds(a.notificationIds);
    }
    updateAlarm(a.id, { enabled: on, notificationIds: ids });
    perm.refresh();
  };

  // Notifications were off and just got allowed (banner button, or back from Settings): schedule this alarm now.
  const healing = useRef(false);
  useEffect(() => {
    if (perm.state !== 'granted' || !a.enabled || a.notificationIds.length > 0 || healing.current) return;
    healing.current = true;
    scheduleAlarm(a)
      .then((r) => {
        if (r.ids.length) updateAlarm(a.id, { notificationIds: r.ids });
      })
      .catch(() => {})
      .finally(() => {
        healing.current = false;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perm.state, a.enabled, a.notificationIds.length]);

  const fixNotifications = async () => {
    if (perm.canAskAgain) {
      // iOS still lets us show the system prompt.
      await ensurePermission();
      perm.refresh();
    } else {
      Linking.openSettings().catch(() => {});
    }
  };

  return (
    <Card style={{ padding: 14, marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFC2D9', borderWidth: 2.5, borderColor: C.ink, overflow: 'hidden', alignItems: 'center' }}>
          <View style={{ marginTop: 2 }}>
            <ParentAvatar who={a.who} mood="sweet" size={58} />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={{ fontFamily: F.disp, fontSize: 48, lineHeight: 54, color: C.ink, letterSpacing: 1 }}>{clockText(a.wake)}</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{w.ampm}</Text>
          </View>
          <Text style={{ fontSize: 13, fontWeight: '600', color: C.inkSoft }}>
            {a.label} wakes you · bed {b.h}:{String(b.m).padStart(2, '0')} {b.ampm}
          </Text>
        </View>
        <Switch
          value={a.enabled}
          onValueChange={toggle}
          trackColor={{ true: C.pink, false: '#d9cfc2' }}
          accessibilityLabel={`Alarm at ${clockText(a.wake)} ${w.ampm}`}
        />
      </View>
      {warn && (
        <View
          accessible
          accessibilityRole="alert"
          style={{ marginTop: 10, padding: 10, borderRadius: 14, borderWidth: 2, borderColor: C.ink, backgroundColor: '#FFF1C2' }}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: C.ink }}>⚠️ Notifications are off</Text>
          <Text style={{ fontSize: 13, fontWeight: '500', lineHeight: 18, color: C.inkSoft, marginTop: 2 }}>
            {a.label} can&apos;t wake you up until notifications are allowed. It only takes a second to fix.
          </Text>
          <Pressable
            onPress={fixNotifications}
            accessibilityRole="button"
            accessibilityLabel={perm.canAskAgain ? 'Turn on notifications' : 'Open Settings to turn on notifications'}
            style={{ marginTop: 8, height: 44, borderRadius: 12, borderWidth: 2, borderColor: C.ink, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 15, fontWeight: '800', color: C.pinkText }}>{perm.canAskAgain ? 'Turn on notifications' : 'Open Settings'}</Text>
          </Pressable>
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        <Chip text={voiceSummary(a)} bg={C.lime} height={24} fontSize={10.5} />
        <Chip text={a.escalation.join(' → ')} height={24} fontSize={10.5} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <NeoButton testID={`home-edit-${a.id}`} label="Edit" font="ui" bg="#fff" height={44} style={{ flex: 1 }} labelStyle={{ fontSize: 16 }} onPress={() => router.push({ pathname: '/setup', params: { alarmId: a.id } })} />
        <NeoButton testID={`home-voices-${a.id}`} label="Voices" font="ui" bg="#fff" height={44} style={{ flex: 1 }} labelStyle={{ fontSize: 16 }} onPress={() => router.push({ pathname: '/onboarding', params: { alarmId: a.id } })} />
        <NeoButton
          testID={`home-delete-${a.id}`}
          label="Delete"
          font="ui"
          bg="#fff"
          color={C.pinkText}
          height={44}
          style={{ flex: 1 }}
          labelStyle={{ fontSize: 16 }}
          onPress={() =>
            Alert.alert('Delete alarm?', 'Their recorded takes for this alarm are deleted too.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  await cancelIds(a.notificationIds);
                  removeAlarm(a.id);
                },
              },
            ])
          }
        />
      </View>
    </Card>
  );
}

/** Dev-only: trigger the ringing flow without waiting for the alarm. Rendered only when SHOW_DEV is true (dev and E2E builds); gated off, not stripped, in production. */
function DevTools({ a }: { a: Alarm }) {
  const { resetAll } = useAlarms();
  const ring = (snooze: number) => router.push({ pathname: '/ring', params: { alarmId: a.id, snooze: String(snooze) } });
  return (
    <View style={[{ borderWidth: 2.5, borderStyle: 'dashed', borderColor: C.ink, borderRadius: 18, padding: 12, backgroundColor: '#FFFBF5' }]}>
      <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: C.ink, marginBottom: 8 }}>DEV ONLY · TEST THE RINGING FLOW</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[
          ['Ring now', 0, 'dev-ring-now'],
          ['Snooze 1', 1, 'dev-snooze-1'],
          ['Snooze 2', 2, 'dev-snooze-2'],
          ['Snooze 3', 3, 'dev-snooze-3'],
        ].map(([label, s, id]) => (
          <Pressable key={label} testID={id as string} onPress={() => ring(s as number)} accessibilityRole="button" style={[{ height: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2.5, borderColor: C.ink, backgroundColor: s === 0 ? C.lime : '#fff', justifyContent: 'center' }, hardShadow(2, 2)]}>
            <Text style={{ fontWeight: '800', color: C.ink }}>{label}</Text>
          </Pressable>
        ))}
        <Pressable
          onPress={async () => {
            const id = await scheduleSnooze(a, 0, 10);
            Alert.alert(id ? 'Scheduled' : 'Not available', id ? 'Test alarm notification in 10 s. Lock the phone or leave the app to see it.' : 'Notifications need iOS/Android and permission.');
          }}
          testID="dev-notify"
          accessibilityRole="button"
          style={[{ height: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2.5, borderColor: C.ink, backgroundColor: '#fff', justifyContent: 'center' }, hardShadow(2, 2)]}
        >
          <Text style={{ fontWeight: '800', color: C.ink }}>Notify in 10 s</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            Alert.alert('Reset app?', 'Deletes all alarms and recordings.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: () => resetAll().then(() => router.replace('/onboarding')) },
            ])
          }
          testID="dev-reset"
          accessibilityRole="button"
          style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center' }}
        >
          <Text style={{ fontWeight: '800', color: C.pinkText }}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { alarms } = useAlarms();
  const saved = alarms.filter((a) => a.configured);
  const first = saved[0];

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Dots color={C.ink} opacity={0.07} size={20} r={2.2} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.chunk, fontSize: 32, letterSpacing: -0.5, color: C.ink }}>
            Get UP ⏰
          </Text>
          <Sticker text="they're on call" bg={C.lime} fontSize={12} style={{ transform: [{ rotate: '4deg' }] }} />
        </View>
        {saved.map((a) => (
          <AlarmCard key={a.id} a={a} />
        ))}
        <NeoButton testID="home-new-alarm" label="+ New alarm" onPress={() => router.push('/onboarding?new=1')} style={{ marginBottom: 20 }} />
        {SHOW_DEV && first ? <DevTools a={first} /> : null}
      </ScrollView>
    </View>
  );
}
