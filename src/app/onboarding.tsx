import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dots } from '@/components/Backgrounds';
import { CheckIcon, Chevron, ShareIcon } from '@/components/Icons';
import { Card, NeoButton } from '@/components/Neo';
import { ParentAvatar } from '@/components/ParentAvatar';
import { PresetSheet } from '@/components/PresetSheet';
import { Sticker } from '@/components/Sticker';
import { ToneRecorderRow, type RowState } from '@/components/ToneRecorderRow';
import { barShape } from '@/components/Waveform';
import { presetById } from '@/lib/presets';
import { newAlarm, useAlarms } from '@/lib/store';
import { deleteTake, persistRecording, takeUri } from '@/lib/takes';
import { C, F, hardShadow } from '@/lib/theme';
import { PICKER_WHO, TONES, WHO_LABEL, type Alarm, type PickerWho, type Tone } from '@/lib/types';
import { usePreview } from '@/lib/usePreview';
import { useReduceMotion } from '@/lib/useReduceMotion';

const MAX_SEC = 8;
const dbToLevel = (db: number) => Math.max(0.08, Math.min(1, (db + 55) / 55));

function downsample(levels: number[], n = 18) {
  if (!levels.length) return barShape(n, 3, 1, false);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * levels.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * levels.length) / n));
    const slice = levels.slice(a, b);
    return Math.max(0.12, Math.max(...slice));
  });
}

function AvatarChip({ who, label, selected, onPress }: { who: PickerWho; label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      testID={`avatar-${who}`}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={label}
      style={{ width: 80, alignItems: 'center', gap: 5 }}
    >
      <View style={{ width: 64, height: 64 }}>
        <View
          style={[
            { position: 'absolute', left: 3, top: 3, width: 58, height: 58, borderRadius: 29, backgroundColor: selected ? '#FFE9A8' : '#fff', borderWidth: 2.5, borderColor: C.ink, overflow: 'hidden', alignItems: 'center' },
            selected ? { boxShadow: `0px 0px 0px 3px ${C.pink}, 4px 4px 0px 0px ${C.ink}` } : hardShadow(3, 3),
          ]}
        >
          <View style={{ marginTop: 2 }}>
            <ParentAvatar who={who} mood="sweet" size={56} />
          </View>
        </View>
        {selected && (
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 20, height: 20, borderRadius: 10, backgroundColor: C.lime, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <CheckIcon size={11} />
          </View>
        )}
      </View>
      <Text numberOfLines={1} ellipsizeMode="tail" style={{ fontSize: 12, fontWeight: selected ? '800' : '600', letterSpacing: 0.2, color: C.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const params = useLocalSearchParams<{ alarmId?: string }>();
  const { alarms, getAlarm, upsertAlarm, updateAlarm } = useAlarms();

  // Draft alarm: the one passed in, an unfinished one, or a fresh one.
  // The alarm id is pinned once at mount. This screen stays mounted under the setup modal, and Save flips
  // `configured` to true; looking the alarm up again by "first unfinished alarm" would then find nothing and
  // re-save this stale draft (same id) over the saved alarm, wiping it (QA issue #1).
  const [draft] = useState(() => newAlarm('dad'));
  const [alarmId] = useState(() => (params.alarmId && getAlarm(params.alarmId) ? params.alarmId : (alarms.find((a) => !a.configured)?.id ?? draft.id)));
  const existing = getAlarm(alarmId);
  const alarm = existing ?? draft;
  const draftSaved = useRef(false);
  useEffect(() => {
    // Create the draft in the store at most once, and only if the pinned alarm doesn't exist yet.
    if (!existing && !draftSaved.current) {
      draftSaved.current = true;
      upsertAlarm(draft);
    }
  }, [existing, draft, upsertAlarm]);

  const update = (patch: Partial<Alarm> | ((a: Alarm) => Partial<Alarm>)) => updateAlarm(alarm.id, patch);

  // ---- recording (expo-audio) ----
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const rs = useAudioRecorderState(recorder, 100);
  const [recTone, setRecTone] = useState<Tone | null>(null);
  const levelsRef = useRef<number[]>([]);
  const [liveLevels, setLiveLevels] = useState<number[]>([]);
  const wasRecording = useRef(false);
  const lastDur = useRef(0); // last duration seen while recording (the recorder state resets to 0 once it has stopped)
  const finalizing = useRef(false);
  const preview = usePreview();
  const [sheet, setSheet] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);

  // Sample metering while recording (callback, ~10 Hz) for the live + saved mini waveform.
  useEffect(() => {
    if (!recTone) return;
    const id = setInterval(() => {
      const m = recorder.getStatus().metering;
      if (typeof m === 'number') levelsRef.current.push(dbToLevel(m));
      setLiveLevels(downsample(levelsRef.current.slice(-16), 16));
    }, 100);
    return () => clearInterval(id);
  }, [recTone, recorder]);

  const finalize = async (tone: Tone, durationMs: number) => {
    if (finalizing.current) return;
    finalizing.current = true;
    try {
      if (recorder.isRecording) await recorder.stop();
      const uri = recorder.uri;
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      if (!uri) throw new Error('No recording file');
      const prev = alarm.takes[tone];
      const file = await persistRecording(uri, alarm.id, tone, prev);
      const levels = downsample(levelsRef.current);
      update((a) => ({ takes: { ...a.takes, [tone]: { file, durationMs: Math.max(durationMs, 300), levels, recordedAt: Date.now() } } }));
    } catch (e) {
      Alert.alert('Recording failed', String((e as Error)?.message ?? e));
    } finally {
      setRecTone(null);
      finalizing.current = false;
    }
  };

  useEffect(() => {
    if (rs.isRecording && rs.durationMillis > 0) lastDur.current = rs.durationMillis;
  }, [rs.isRecording, rs.durationMillis]);

  // Auto-stop at MAX_SEC (record({ forDuration })) → finalize. durationMillis is already 0 by now, so use the last seen value.
  useEffect(() => {
    if (recTone && wasRecording.current && !rs.isRecording) {
      const d = Math.max(rs.durationMillis, lastDur.current);
      finalize(recTone, d >= MAX_SEC * 1000 - 500 ? MAX_SEC * 1000 : d);
    }
    wasRecording.current = rs.isRecording;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rs.isRecording]);

  const startRecording = async (tone: Tone) => {
    if (recTone) return;
    preview.stop();
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Microphone needed', 'Allow microphone access in Settings to record their takes, or use a preset voice.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      levelsRef.current = [];
      lastDur.current = 0;
      setLiveLevels([]);
      recorder.record({ forDuration: MAX_SEC });
      setRecTone(tone);
    } catch (e) {
      Alert.alert('Could not start recording', String((e as Error)?.message ?? e));
    }
  };

  const stopRecording = () => {
    if (recTone) finalize(recTone, rs.durationMillis);
  };

  const preset = presetById(alarm.presetId);
  const rowState = (tone: Tone): RowState => {
    if (recTone === tone) return 'recording';
    if (alarm.takes[tone]) return 'recorded';
    return alarm.presetChosen ? 'preset' : 'empty';
  };
  const presetLevels = useMemo(() => barShape(18, 3, 1, false), []);

  const pickWho = (who: PickerWho) => update({ who, label: who === 'guardian' && alarm.who === 'guardian' ? alarm.label : WHO_LABEL[who] });

  const applyPreset = (id: Alarm['presetId']) => {
    if (recTone) return; // never write a take on top of a preset choice
    const p = presetById(id);
    // Picking a preset fills all three slots: drop any recorded takes.
    TONES.forEach((t) => alarm.takes[t] && deleteTake(alarm.takes[t]!));
    update({ presetId: id, presetChosen: true, takes: {}, who: p.who, label: p.name });
    setSheet(false);
  };

  const goNext = () => {
    preview.stop();
    router.push({ pathname: '/setup', params: { alarmId: alarm.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Dots color={C.ink} opacity={0.07} size={20} r={2.2} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + 20, paddingHorizontal: 20 }}>
        {/* progress + skip */}
        <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel="Step 1 of 3" accessible>
            {[30, 14, 14].map((w, i) => (
              <View key={i} style={{ width: w, height: 8, borderRadius: 4, borderWidth: 2, borderColor: C.ink, backgroundColor: i === 0 ? C.pink : '#fff' }} />
            ))}
          </View>
          <Pressable
            onPress={() => {
              if (!TONES.some((t) => alarm.takes[t])) update({ presetChosen: true });
              goNext();
            }}
            disabled={!!recTone}
            accessibilityRole="button"
            accessibilityState={{ disabled: !!recTone }}
            style={{ minWidth: 60, height: 44, alignItems: 'flex-end', justifyContent: 'center', opacity: recTone ? 0.4 : 1 }}
          >
            <Text style={{ fontSize: 17, fontWeight: '600', color: C.ink }}>Skip</Text>
          </Pressable>
        </View>

        <Text accessibilityRole="header" style={{ fontFamily: F.chunk, fontSize: 30, lineHeight: 34, letterSpacing: -0.5, color: C.ink, marginTop: -4 }}>
          Recruit your
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ backgroundColor: C.pink, borderWidth: 2.5, borderColor: C.ink, borderRadius: 8, paddingHorizontal: 8, transform: [{ rotate: '-2deg' }] }}>
            <Text style={{ fontFamily: F.chunk, fontSize: 30, lineHeight: 34, letterSpacing: -0.5, color: C.ink }}>alarm</Text>
          </View>
          <Text style={{ fontSize: 30 }}>📣</Text>
        </View>
        <Text style={{ fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: C.inkSoft, marginTop: 2 }}>
          Record any parent or guardian. They do the scolds. You just receive them. 💅
        </Text>

        <Text style={{ fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, color: C.ink, marginTop: 8 }}>THIS ALARM&apos;S VOICE</Text>
        <View style={{ height: 92, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 6 }} accessibilityRole="radiogroup">
          {PICKER_WHO.map((w) => (
            <AvatarChip key={w} who={w} label={w === 'guardian' && alarm.who === 'guardian' ? alarm.label : WHO_LABEL[w]} selected={alarm.who === w} onPress={() => pickWho(w)} />
          ))}
        </View>
        {alarm.who === 'guardian' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.ink }}>What do you call them?</Text>
            <TextInput
              value={alarm.label}
              onChangeText={(t) => update({ label: t.slice(0, 18) })}
              onBlur={() => !alarm.label.trim() && update({ label: 'Guardian' })}
              placeholder="Guardian"
              accessibilityLabel="Custom label for this guardian"
              autoCapitalize="words"
              returnKeyType="done"
              style={{ flex: 1, height: 40, borderWidth: 2.5, borderColor: C.ink, borderRadius: 12, backgroundColor: '#fff', paddingHorizontal: 10, fontSize: 15, fontWeight: '700', color: C.ink }}
            />
          </View>
        )}

        {/* invite link (UI only) */}
        <View style={{ marginTop: 2 }}>
          <Card style={{ height: 118, backgroundColor: C.pink, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text style={{ fontFamily: F.chunk, fontSize: 18, lineHeight: 20, color: C.ink }}>Send them the link 📲</Text>
            <Text style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 16, marginTop: 2, color: C.ink, paddingRight: 14 }}>
              They record three takes. You just receive the emotional damage.
            </Text>
            <View style={{ position: 'absolute', left: 14, right: 14, bottom: 10, height: 44, flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, backgroundColor: '#fff', borderWidth: 2.5, borderColor: C.ink, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 12 }}>
                <Text numberOfLines={1} style={{ fontWeight: '700', fontSize: 13.5, color: C.ink }}>
                  🔗 getup.app/m/x7Qp
                </Text>
              </View>
              <Pressable
                onPress={() => Alert.alert('Coming soon', 'Invite links are not live yet. Record them yourself (ask first) or pick a preset.')}
                accessibilityRole="button"
                accessibilityLabel="Share invite link (coming soon)"
                style={{ width: 104, borderRadius: 18, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <ShareIcon size={17} />
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Share</Text>
              </Pressable>
            </View>
          </Card>
          <Sticker text={'they\u2019ll reply\n\u201cok.\u201d 👍'} bg={C.lime} fontSize={11} style={{ position: 'absolute', right: 0, top: -8, transform: [{ rotate: '4deg' }] }} />
        </View>

        <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: C.ink, marginTop: 12, marginBottom: 6 }}>
          OR RECORD THEM YOURSELF <Text style={{ fontWeight: '600', opacity: 0.65, letterSpacing: 0 }}>(ask first)</Text>
        </Text>
        <View style={{ gap: 6 }}>
          {TONES.map((tone) => {
            const st = rowState(tone);
            const take = alarm.takes[tone];
            return (
              <ToneRecorderRow
                key={tone}
                tone={tone}
                who={alarm.who}
                state={st}
                ms={st === 'recording' ? rs.durationMillis : take?.durationMs ?? 0}
                levels={st === 'recording' ? liveLevels : take?.levels ?? presetLevels}
                presetName={preset.name}
                playing={preview.playingKey === tone}
                disabled={!!recTone && recTone !== tone}
                onMic={() => startRecording(tone)}
                onStop={stopRecording}
                onPlay={() => preview.toggle(tone, take ? { uri: takeUri(take) } : preset.takes[tone])}
              />
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            preview.stop();
            setSheetKey((k) => k + 1);
            setSheet(true);
          }}
          disabled={!!recTone}
          accessibilityRole="button"
          accessibilityState={{ disabled: !!recTone }}
          accessibilityLabel={`No one around? Use a preset. Current preset: ${preset.name}`}
          style={{ marginTop: 8, opacity: recTone ? 0.5 : 1, height: 50, backgroundColor: '#fff', borderWidth: 2.5, borderColor: C.ink, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10 }}
        >
          <Text style={{ fontSize: 24 }}>🎭</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontWeight: '800', color: C.ink }}>No one around? Use a preset</Text>
            <Text style={{ fontSize: 11.5, fontWeight: '600', opacity: 0.65, color: C.ink }}>{preset.name} · sweet → firm → angry</Text>
          </View>
          <Chevron size={18} />
        </Pressable>

        <NeoButton testID="onboarding-next" label="Set the alarm →" onPress={goNext} disabled={!!recTone} style={{ marginTop: 10 }} />
        {Platform.OS === 'web' && <Text style={{ marginTop: 8, fontSize: 11, opacity: 0.5, color: C.ink }}>Web preview: recordings are not saved.</Text>}
      </ScrollView>

      <PresetSheet key={sheetKey} visible={sheet} initial={alarm.presetId} reduceMotion={reduceMotion} onClose={() => setSheet(false)} onUse={applyPreset} />
    </View>
  );
}
