import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dots } from '@/components/Backgrounds';
import { EscalationList } from '@/components/EscalationList';
import { Emoji, Sticker } from '@/components/Sticker';
import { TimeWheel } from '@/components/TimeWheel';
import { scheduleAlarm, showNotificationsOffAlert } from '@/lib/notifications';
import { useAlarms } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { formatDuration, sleepMinutes } from '@/lib/time';
import type { HM, Tone } from '@/lib/types';
import { useReduceMotion } from '@/lib/useReduceMotion';

export default function Setup() {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { alarmId } = useLocalSearchParams<{ alarmId?: string }>();
  const { getAlarm, updateAlarm, setOnboarded } = useAlarms();
  const alarm = getAlarm(alarmId);

  const [bed, setBed] = useState<HM>(alarm?.bedtime ?? { h: 22, m: 0 });
  const [wake, setWake] = useState<HM>(alarm?.wake ?? { h: 6, m: 30 });
  const [order, setOrder] = useState<Tone[]>(alarm?.escalation ?? ['sweet', 'firm', 'angry']);
  const [saving, setSaving] = useState(false);

  if (!alarm) return null;
  const isNew = !alarm.configured;
  const sleep = sleepMinutes(bed, wake);
  const proud = sleep >= 7 * 60;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const save = async () => {
    setSaving(true);
    const next = { ...alarm, bedtime: bed, wake, escalation: order, enabled: true };
    let ids: string[] = [];
    let blocked = false;
    try {
      ({ ids, blocked } = await scheduleAlarm(next));
    } catch (e) {
      Alert.alert('Alarm saved, but not scheduled', String((e as Error)?.message ?? e));
    }
    updateAlarm(alarm.id, { bedtime: bed, wake, escalation: order, enabled: true, configured: true, notificationIds: ids });
    setOnboarded(true);
    setSaving(false);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/home');
    if (blocked) showNotificationsOffAlert();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Dots color={C.ink} opacity={0.07} size={20} r={2.2} />
      {/* nav bar */}
      <View style={{ paddingTop: insets.top > 30 ? insets.top + 2 : 12, height: (insets.top > 30 ? insets.top + 2 : 12) + 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
        <Pressable testID="setup-cancel" onPress={close} accessibilityRole="button" style={{ minWidth: 70, height: 44, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '500', color: C.pinkText }}>Cancel</Text>
        </Pressable>
        <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.ink }}>
          {isNew ? 'New alarm' : 'Edit alarm'}
        </Text>
        <Pressable testID="setup-save" onPress={save} disabled={saving} accessibilityRole="button" style={{ minWidth: 70, height: 44, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: C.pinkText, opacity: saving ? 0.4 : 1 }}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
          <Text style={{ fontFamily: F.chunk, fontSize: 30, lineHeight: 36, letterSpacing: -0.5, color: C.ink }}>Wake me up, </Text>
          <View style={{ maxWidth: 333, backgroundColor: C.pink, borderWidth: 2.5, borderColor: C.ink, borderRadius: 8, paddingHorizontal: 7, transform: [{ rotate: '-2deg' }] }}>
            <Text numberOfLines={1} style={{ fontFamily: F.chunk, fontSize: 30, lineHeight: 36, letterSpacing: -0.5, color: C.ink }}>{alarm.label.toLowerCase()}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
          <TimeWheel label="Bedtime" emoji="😴" value={bed} onChange={setBed} />
          <TimeWheel label="Wake up" emoji="☀️" value={wake} onChange={setWake} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
          <Sticker
            text={`${formatDuration(sleep)} of sleep. ${proud ? 'they\u2019re proud 🥹' : 'they\u2019re worried 😬'}`}
            bg={C.lime}
            fontSize={13}
            style={{ transform: [{ rotate: '-1.5deg' }] }}
          />
          <Emoji ch="📵" size={30} style={{ transform: [{ rotate: '10deg' }] }} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 2, justifyContent: 'space-between', alignItems: 'baseline', marginTop: 24, marginBottom: 10 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 12.5, fontWeight: '800', letterSpacing: 0.8, color: C.ink }}>
            VOICE ESCALATION · {alarm.label.toUpperCase()}
          </Text>
          <Text style={{ marginLeft: 'auto', fontSize: 12, fontWeight: '600', opacity: 0.65, color: C.ink }}>hold &amp; drag ≡ to reorder</Text>
        </View>
        <EscalationList order={order} onChange={setOrder} who={alarm.who} reduceMotion={reduceMotion} />
      </ScrollView>
    </View>
  );
}
