import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { C, F } from '@/lib/theme';
import type { Stage } from '@/lib/types';
import { ND } from '@/lib/useReduceMotion';

const POS = [10, 36, 66, 94];
const FACE = ['🙂', '😐', '😠', '🤬'];
const LABEL = ['SWEET', 'GENTLE', 'FIRM', 'ANGRY'];

/** Mood meter: gradient bar + emoji marker. Springs between stages; instant under Reduce Motion. */
export function MoodMeter({ stage, width, reduceMotion }: { stage: Stage; width: number; reduceMotion: boolean }) {
  const x = useState(() => new Animated.Value((POS[stage] / 100) * width))[0];
  useEffect(() => {
    const to = (POS[stage] / 100) * width;
    if (reduceMotion) x.setValue(to);
    else Animated.spring(x, { toValue: to, useNativeDriver: ND, friction: 6 }).start();
  }, [stage, width, reduceMotion, x]);

  return (
    <View
      style={{ width }}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Mood: ${LABEL[stage].toLowerCase()}`}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.chunk, fontSize: 11, letterSpacing: 0.8, color: C.ink }}>THE MOOD · </Text>
          <View style={{ backgroundColor: '#000', borderRadius: 5, paddingHorizontal: 6 }}>
            <Text style={{ fontFamily: F.chunk, fontSize: 11, letterSpacing: 0.8, color: C.lime }}>{LABEL[stage]}</Text>
          </View>
        </View>
        <Text style={{ fontFamily: F.chunk, fontSize: 11, letterSpacing: 0.8, color: C.ink }}>SWEET  ·  FIRM  ·  ANGRY</Text>
      </View>
      <View style={{ height: 22 }}>
        <LinearGradient
          colors={['#FFB3CF', '#FFD23F', '#FF7A1A', '#FF1F3D']}
          locations={[0, 0.35, 0.65, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: '#000' }}
        />
        <Animated.View
          style={{ position: 'absolute', left: -14, top: -8, width: 28, height: 34, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: x }] }}
        >
          <Text style={{ fontSize: 24, lineHeight: 30 }}>{FACE[stage]}</Text>
        </Animated.View>
      </View>
    </View>
  );
}
