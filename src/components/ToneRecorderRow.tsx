import { Pressable, Text, View } from 'react-native';

import { TONE_NAME, TONE_SCRIPT } from '@/lib/copy';
import { C, hardShadow, TONE_BG } from '@/lib/theme';
import type { Tone, Who } from '@/lib/types';

import { MicIcon, PauseIcon, PlayIcon, RecDot, StopIcon } from './Icons';
import { Chip, FaceDot } from './Neo';
import { ParentAvatar } from './ParentAvatar';
import { MiniWave } from './Waveform';

export type RowState = 'empty' | 'recording' | 'recorded' | 'preset';

const fmt = (ms: number) => `0:${String(Math.min(59, Math.floor(ms / 1000))).padStart(2, '0')}`;

type Props = {
  tone: Tone;
  who: Who;
  state: RowState;
  /** recorded / preset duration or live elapsed */
  ms: number;
  levels: number[];
  presetName: string;
  playing: boolean;
  disabled: boolean;
  onMic: () => void;
  onStop: () => void;
  onPlay: () => void;
};

/** ToneRecorderRow (design 01): states empty / recording / recorded, plus "preset" when a stand-in voice fills it. */
export function ToneRecorderRow({ tone, who, state, ms, levels, presetName, playing, disabled, onMic, onStop, onPlay }: Props) {
  const empty = state === 'empty';
  const live = state === 'recording';
  const filled = state === 'recorded' || state === 'preset';
  const name = TONE_NAME[tone];

  return (
    <View
      style={[
        {
          height: 74,
          borderRadius: 18,
          borderWidth: 2.5,
          borderColor: C.ink,
          borderStyle: empty ? 'dashed' : 'solid',
          backgroundColor: live ? C.recLive : empty ? C.emptyRow : C.paper,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 10,
        },
        empty ? null : hardShadow(4, 4),
      ]}
    >
      <FaceDot bg={TONE_BG[tone]} size={46}>
        <ParentAvatar who={who} mood={tone} size={46} />
      </FaceDot>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{name}</Text>
          {state === 'recorded' && <Chip text="Recorded" bg={C.lime} height={18} fontSize={10} style={{ paddingHorizontal: 7 }} />}
          {state === 'preset' && <Chip text={`Preset · ${presetName}`} bg={C.lime} height={18} fontSize={10} style={{ paddingHorizontal: 7 }} />}
          {live && <Chip text="Recording" bg={C.pink} height={18} fontSize={10} style={{ paddingHorizontal: 7 }} />}
          {empty && <Chip text="Needs a take" height={18} fontSize={10} style={{ paddingHorizontal: 7 }} />}
        </View>
        <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '500', fontStyle: 'italic', lineHeight: 15, marginTop: 1, color: C.ink }}>
          “{TONE_SCRIPT[tone]}”
        </Text>
        {filled && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <MiniWave levels={levels.slice(0, state === 'recorded' ? 14 : 12)} color={C.pink} />
            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '800', color: C.ink }}>
              {state === 'recorded' ? `${fmt(ms)} ✓ saved` : 'stand-in'}
            </Text>
            <Pressable
              testID={`tone-${tone}-rerecord`}
              onPress={onMic}
              disabled={disabled}
              hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Re-record ${name} take`}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: C.pinkText, textDecorationLine: 'underline' }}>re-record</Text>
            </Pressable>
          </View>
        )}
        {live && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <RecDot />
            <MiniWave levels={levels} color={C.ink} />
            <Text style={{ fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'], color: C.ink }}>REC {fmt(ms)}</Text>
          </View>
        )}
        {empty && <Text style={{ fontSize: 11, fontWeight: '700', marginTop: 4, opacity: 0.6, color: C.ink }}>Tap the mic · max 8 sec</Text>}
      </View>
      {filled && (
        <Pressable
          testID={`tone-${tone}-play`}
          onPress={onPlay}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={playing ? `Pause ${name} take` : `Play ${name} take`}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.lime, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', paddingLeft: playing ? 0 : 2 }}
        >
          {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        </Pressable>
      )}
      {live && (
        <Pressable
          testID={`tone-${tone}-stop`}
          onPress={onStop}
          accessibilityRole="button"
          accessibilityLabel={`Stop recording ${name} take`}
          style={[
            { width: 48, height: 48, borderRadius: 24, backgroundColor: C.ink, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
            { boxShadow: '0px 0px 0px 5px rgba(255,46,136,0.38)' },
          ]}
        >
          <StopIcon size={16} />
        </Pressable>
      )}
      {empty && (
        <Pressable
          testID={`tone-${tone}-record`}
          onPress={onMic}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Record ${name} take`}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.pink, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
        >
          <MicIcon color={C.ink} size={22} />
        </Pressable>
      )}
    </View>
  );
}

