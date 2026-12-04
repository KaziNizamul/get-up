import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { SLOT_LABEL, TONE_NAME, TONE_SHORT } from '@/lib/copy';
import { C, hardShadow, TONE_BG } from '@/lib/theme';
import type { Tone, Who } from '@/lib/types';
import { ND } from '@/lib/useReduceMotion';

import { DragHandle } from './Icons';
import { FaceDot } from './Neo';
import { ParentAvatar } from './ParentAvatar';

const ROW = 76;
const STEP = 94;

function move<T>(arr: T[], from: number, to: number) {
  const next = arr.slice();
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}

type RowProps = {
  tone: Tone;
  slot: number;
  who: Who;
  lifted: boolean;
  dragY: number | null;
  reduceMotion: boolean;
  onDragStart: () => void;
  onDrag: (dy: number) => void;
  onDrop: (dy: number) => void;
  onMove: (dir: -1 | 1) => void;
  count: number;
};

function Row({ tone, slot, who, lifted, dragY, reduceMotion, onDragStart, onDrag, onDrop, onMove, count }: RowProps) {
  const y = useState(() => new Animated.Value(slot * STEP))[0];

  useEffect(() => {
    if (dragY !== null) {
      y.setValue(dragY);
      return;
    }
    if (reduceMotion) y.setValue(slot * STEP);
    else Animated.spring(y, { toValue: slot * STEP, useNativeDriver: ND, friction: 8, tension: 90 }).start();
  }, [slot, dragY, reduceMotion, y]);

  const pan = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: Platform.OS === 'web' ? 0 : 120,
    onActivate: () => onDragStart(),
    onUpdate: (e) => onDrag(e.translationY),
    onDeactivate: (e) => onDrop(e.translationY),
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          height: ROW,
          zIndex: lifted ? 20 : 1,
          transform: [{ translateY: y }, ...(lifted ? [{ rotate: '-1.2deg' }, { scale: 1.02 }] : [])],
        },
      ]}
    >
      <View
        style={[
          {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 10,
            paddingRight: 4,
            borderWidth: 2.5,
            borderColor: C.ink,
            borderRadius: 16,
            backgroundColor: lifted ? C.recLive : C.paper,
          },
          lifted ? hardShadow(6, 8) : hardShadow(3, 3),
        ]}
        accessible
        accessibilityLabel={`${slot + 1}. ${TONE_NAME[tone]}. ${SLOT_LABEL[slot]}. ${TONE_SHORT[tone]}`}
        accessibilityHint="Use the actions to move this voice up or down"
        accessibilityActions={[
          ...(slot > 0 ? [{ name: 'moveUp', label: 'Move up' }] : []),
          ...(slot < count - 1 ? [{ name: 'moveDown', label: 'Move down' }] : []),
        ]}
        onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === 'moveUp' ? -1 : 1)}
      >
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{slot + 1}</Text>
        </View>
        <FaceDot bg={TONE_BG[tone]} size={40}>
          <ParentAvatar who={who} mood={tone} size={40} />
        </FaceDot>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', lineHeight: 19, color: C.ink }}>{TONE_NAME[tone]}</Text>
          <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '500', lineHeight: 15, opacity: 0.8, color: C.ink }}>
            {SLOT_LABEL[slot]} · {TONE_SHORT[tone]}
          </Text>
        </View>
        <GestureDetector gesture={pan}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden>
            <DragHandle />
          </View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

/** Reorderable escalation list: hold & drag ≡ (custom, gesture-handler v3 pan). VoiceOver: move up/down actions. */
export function EscalationList({ order, onChange, who, reduceMotion }: { order: Tone[]; onChange: (o: Tone[]) => void; who: Who; reduceMotion: boolean }) {
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);

  const target = (from: number, dy: number) => Math.max(0, Math.min(order.length - 1, Math.round((from * STEP + dy) / STEP)));
  const preview = drag ? move(order, drag.from, target(drag.from, drag.dy)) : order;

  return (
    <View style={{ height: STEP * (order.length - 1) + ROW }}>
      {order.map((tone, i) => {
        const isDragged = drag?.from === i;
        const slot = preview.indexOf(tone);
        return (
          <Row
            key={tone}
            tone={tone}
            who={who}
            count={order.length}
            slot={isDragged ? target(i, drag!.dy) : slot}
            lifted={isDragged}
            dragY={isDragged ? i * STEP + drag!.dy : null}
            reduceMotion={reduceMotion}
            onDragStart={() => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              setDrag({ from: i, dy: 0 });
            }}
            onDrag={(dy) => setDrag((d) => (d ? { ...d, dy } : d))}
            onDrop={(dy) => {
              const to = target(i, dy);
              setDrag(null);
              if (to !== i) onChange(move(order, i, to));
            }}
            onMove={(dir) => {
              const to = i + dir;
              if (to >= 0 && to < order.length) onChange(move(order, i, to));
            }}
          />
        );
      })}
    </View>
  );
}
