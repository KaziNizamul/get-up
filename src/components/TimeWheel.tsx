import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { C } from '@/lib/theme';
import { from12, pad2, to12 } from '@/lib/time';
import type { HM } from '@/lib/types';

import { Card } from './Neo';

const ITEM = 26;
const VISIBLE = 5;

type ColProps = {
  values: string[];
  index: number;
  onChange: (i: number) => void;
  width: number;
  a11yLabel: string;
  testID?: string;
};

/** One snapping wheel column (custom so two fit side by side and it renders on web too). */
function WheelColumn({ values, index, onChange, width, a11yLabel, testID }: ColProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const [live, setLive] = useState(index);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (dragging.current) return;
    setLive(index);
    ref.current?.scrollTo({ y: index * ITEM, animated: false });
  }, [index]);

  const commit = useCallback(
    (y: number) => {
      const i = Math.max(0, Math.min(values.length - 1, Math.round(y / ITEM)));
      dragging.current = false;
      if (Platform.OS === 'web') ref.current?.scrollTo({ y: i * ITEM, animated: true });
      if (i !== index) onChange(i);
    },
    [values.length, index, onChange],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const i = Math.max(0, Math.min(values.length - 1, Math.round(y / ITEM)));
    if (i !== live) {
      setLive(i);
      if (Platform.OS === 'ios') Haptics.selectionAsync().catch(() => {});
    }
    if (Platform.OS === 'web') {
      if (settle.current) clearTimeout(settle.current);
      settle.current = setTimeout(() => commit(y), 140);
    }
  };

  const step = (d: number) => {
    const i = Math.max(0, Math.min(values.length - 1, index + d));
    if (i !== index) onChange(i);
  };

  return (
    <View
      testID={testID}
      style={{ width, height: ITEM * VISIBLE }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={a11yLabel}
      accessibilityValue={{ text: values[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => (dragging.current = true)}
        onMomentumScrollEnd={(e) => commit(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => {
          const v = e.nativeEvent.velocity?.y ?? 0;
          if (Math.abs(v) < 0.05) commit(e.nativeEvent.contentOffset.y);
        }}
        contentOffset={{ x: 0, y: index * ITEM }}
        contentContainerStyle={{ paddingVertical: ITEM * 2 }}
        nestedScrollEnabled
      >
        {values.map((v, i) => {
          const d = Math.abs(i - live);
          return (
            <View key={v + i} style={{ height: ITEM, alignItems: 'center', justifyContent: 'center' }}>
              <Text
                style={{
                  fontSize: d === 0 ? 21 : d === 1 ? 17 : 14,
                  fontWeight: d === 0 ? '600' : '500',
                  opacity: d === 0 ? 1 : d === 1 ? 0.55 : 0.25,
                  color: C.ink,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {v}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINS = Array.from({ length: 12 }, (_, i) => pad2(i * 5));
const AMPM = ['AM', 'PM'];

/** Time wheel card (design: 171×196 card, label row, highlighted band, h : mm AM/PM). */
export function TimeWheel({ label, emoji, value, onChange, width = 171 }: { label: string; emoji: string; value: HM; onChange: (v: HM) => void; width?: number }) {
  const t = to12(value);
  const hIdx = t.h - 1;
  const mIdx = Math.round(t.m / 5) % 12;
  const aIdx = t.ampm === 'AM' ? 0 : 1;
  const inner = width - 20;
  const colW = Math.floor((inner - 12) / 3.1);
  const idBase = `wheel-${label === 'Wake up' ? 'wake' : label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const set = (h: number, m: number, a: number) => onChange(from12(h + 1, m * 5, AMPM[a] as 'AM' | 'PM'));

  return (
    <Card style={{ width, height: 196, borderRadius: 20 }}>
      <Text style={{ paddingTop: 9, paddingHorizontal: 12, fontSize: 12, fontWeight: '800', letterSpacing: 0.5, color: C.ink }}>
        {emoji} {label.toUpperCase()}
      </Text>
      <View style={{ position: 'absolute', left: 10, right: 10, top: 88, height: 32, borderRadius: 9, backgroundColor: C.wheelBand }} />
      <View style={{ position: 'absolute', left: 10, right: 10, top: 39, flexDirection: 'row', justifyContent: 'center' }}>
        <WheelColumn values={HOURS} index={hIdx} onChange={(i) => set(i, mIdx, aIdx)} width={colW} a11yLabel={`${label} hour`} testID={`${idBase}-hour`} />
        <View style={{ width: 12, height: ITEM * VISIBLE, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: C.ink }}>:</Text>
        </View>
        <WheelColumn values={MINS} index={mIdx} onChange={(i) => set(hIdx, i, aIdx)} width={colW} a11yLabel={`${label} minutes`} testID={`${idBase}-minute`} />
        <WheelColumn values={AMPM} index={aIdx} onChange={(i) => set(hIdx, mIdx, i)} width={colW - 4} a11yLabel={`${label} AM or PM`} testID={`${idBase}-ampm`} />
      </View>
    </Card>
  );
}
