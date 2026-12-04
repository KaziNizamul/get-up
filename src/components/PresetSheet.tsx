import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRESETS, type PresetVoice } from '@/lib/presets';
import { C, F, hardShadow } from '@/lib/theme';
import type { PresetId } from '@/lib/types';
import { formatClock, usePreview } from '@/lib/usePreview';
import { ND } from '@/lib/useReduceMotion';

import { CheckIcon, PauseIcon, PlayIcon, XIcon } from './Icons';
import { Chip, NeoButton } from './Neo';
import { ParentAvatar } from './ParentAvatar';
import { Sticker } from './Sticker';
import { barShape, MiniWave } from './Waveform';

const PIPS = ['#FFC2D9', '#FFB020', '#FF5C4A'];
const PREVIEW_TONE = 'firm' as const;

function TonePips() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {PIPS.map((c) => (
        <View key={c} style={{ width: 7, height: 7, borderRadius: 3, backgroundColor: c, borderWidth: 1.5, borderColor: C.ink, marginRight: 3 }} />
      ))}
      <Text style={{ fontSize: 9.5, fontWeight: '700', letterSpacing: 0.2, color: C.inkSoft, marginLeft: 3 }}>sweet → angry</Text>
    </View>
  );
}

function PresetRow({
  p,
  selected,
  previewing,
  time,
  reduceMotion,
  onSelect,
  onPreview,
}: {
  p: PresetVoice;
  selected: boolean;
  previewing: boolean;
  time: number;
  reduceMotion: boolean;
  onSelect: () => void;
  onPreview: () => void;
}) {
  const [levels] = useState(() => barShape(12, 11, 1, true));
  // The select area and the preview button are SIBLING Pressables (not nested), so VoiceOver and Maestro
  // can reach both. The preview button is overlaid where it used to sit, so the row looks the same.
  return (
    <View style={{ marginBottom: 4 }}>
      <Pressable
        testID={`preset-row-${p.id}`}
        onPress={onSelect}
        accessibilityRole="radio"
        accessibilityState={{ selected, checked: selected }}
        accessibilityLabel={`${p.name}, ${p.role}. ${p.vibe}`}
        style={[
          {
            height: 68,
            borderRadius: 18,
            borderWidth: 2.5,
            borderColor: selected ? C.pink : C.ink,
            backgroundColor: selected ? C.recLive : C.paper,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 8,
          },
          selected || previewing ? hardShadow(4, 4) : hardShadow(2, 2),
        ]}
      >
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFE9A8', borderWidth: 2.5, borderColor: C.ink, overflow: 'hidden', alignItems: 'center' }}>
          <View style={{ marginTop: 1 }}>
            <ParentAvatar who={p.who} mood={p.mood} size={48} />
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.ink }}>{p.name}</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', opacity: 0.55, color: C.ink }}>{p.role}</Text>
            {selected ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 18, borderRadius: 999, borderWidth: 2, borderColor: C.ink, backgroundColor: C.lime, paddingHorizontal: 7 }}>
                <CheckIcon size={10} />
                <Text style={{ fontSize: 10, fontWeight: '800', color: C.ink }}>SELECTED</Text>
              </View>
            ) : previewing ? (
              <Chip text="Previewing" bg={C.pink} height={18} fontSize={10} style={{ paddingHorizontal: 7 }} />
            ) : null}
          </View>
          {previewing ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <MiniWave levels={levels} color={C.pink} w={2.5} gap={1.8} h={12} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: C.pinkText }}>
                {PREVIEW_TONE} take · {formatClock(time)}
              </Text>
            </View>
          ) : (
            <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '500', lineHeight: 14, marginTop: 1, color: C.inkSoft }}>
              {p.vibe}
            </Text>
          )}
          <TonePips />
        </View>
        {/* space kept for the overlaid preview button */}
        <View style={{ width: 44, height: 44 }} />
      </Pressable>
      <Pressable
        testID={`preset-preview-${p.id}`}
        onPress={onPreview}
        accessibilityRole="button"
        accessibilityLabel={previewing ? 'Pause preview' : `Preview ${p.name}`}
        style={[
          { position: 'absolute', right: 10.5, top: 12, width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
          previewing
            ? { backgroundColor: C.ink, ...(reduceMotion ? {} : { boxShadow: '0px 0px 0px 5px rgba(255,46,136,0.38)' }) }
            : { backgroundColor: C.lime, paddingLeft: 2 },
        ]}
      >
        {previewing ? <PauseIcon color="#fff" size={16} /> : <PlayIcon size={16} />}
      </Pressable>
    </View>
  );
}

/**
 * Preset voice sheet (design v5 / 08). RN Modal + dimmed backdrop so onboarding stays visible underneath.
 * Selection is local until "Use this voice" commits it. Backdrop / X dismiss without changes.
 */
export function PresetSheet({
  visible,
  initial,
  reduceMotion,
  onClose,
  onUse,
}: {
  visible: boolean;
  initial: PresetId;
  reduceMotion: boolean;
  onClose: () => void;
  onUse: (id: PresetId) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Local selection; the parent remounts the sheet (key) on every open so it starts from `initial`.
  const [sel, setSel] = useState<PresetId>(initial);
  const preview = usePreview();
  const slide = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (visible) {
      slide.setValue(reduceMotion ? 0 : 1);
      if (!reduceMotion) Animated.spring(slide, { toValue: 0, useNativeDriver: ND, friction: 10, tension: 70 }).start();
    } else {
      preview.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const close = () => {
    preview.stop();
    onClose();
  };
  const chosen = PRESETS.find((p) => p.id === sel)!;
  const sheetH = Math.min(height - Math.max(insets.top, 20) - 150, 640);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(23,16,43,0.55)' }}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              height: sheetH,
              backgroundColor: C.cream,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderWidth: 2.5,
              borderBottomWidth: 0,
              borderColor: C.ink,
              transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, sheetH + 40] }) }],
            },
            hardShadow(0, -10),
          ]}
        >
          <View style={{ alignSelf: 'center', marginTop: 8, width: 40, height: 5, borderRadius: 3, backgroundColor: C.ink, opacity: 0.28 }} />
          <Sticker text="no paperwork 💅" bg={C.lime} fontSize={11} style={{ position: 'absolute', right: 64, top: -18, transform: [{ rotate: '8deg' }], zIndex: 4 }} />
          <View style={{ paddingHorizontal: 20, paddingTop: 11, paddingRight: 70 }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.chunk, fontSize: 24, lineHeight: 26, letterSpacing: -0.4, color: C.ink }}>
              Pick a stand-in parent
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: '500', color: C.inkSoft, marginTop: 4 }}>
              They don&apos;t know you. They will still be disappointed.
            </Text>
          </View>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[
              { position: 'absolute', right: 12, top: 18, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
              hardShadow(3, 3),
            ]}
          >
            <XIcon size={16} />
          </Pressable>
          <ScrollView style={{ flex: 1, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}>
            {PRESETS.map((p) => (
              <View key={p.id} style={{ marginBottom: 4 }}>
                <PresetRow
                  p={p}
                  selected={sel === p.id}
                  previewing={preview.playingKey === p.id}
                  time={preview.currentTime}
                  reduceMotion={reduceMotion}
                  onSelect={() => setSel(p.id)}
                  onPreview={() => preview.toggle(p.id, p.takes[PREVIEW_TONE])}
                />
              </View>
            ))}
          </ScrollView>
          <View style={{ borderTopWidth: 2.5, borderColor: C.ink, backgroundColor: C.cream, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16) }}>
            <NeoButton
              testID="preset-use-voice"
              label="Use this voice"
              accessibilityLabel={`Use ${chosen.name}’s voice`}
              onPress={() => {
                preview.stop();
                onUse(sel);
              }}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
