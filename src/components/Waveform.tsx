import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, View } from 'react-native';

import { ND } from '@/lib/useReduceMotion';

/** Deterministic pseudo-random (mulberry32) so the snapshot matches across renders. */
function rng(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function barShape(n: number, seed: number, amp: number, spiky: boolean, minh = 0.12) {
  const r = rng(seed + 1);
  return Array.from({ length: n }, (_, i) => {
    const env = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.55 + seed));
    const v = spiky ? r() * 0.5 + 0.5 : env * (0.55 + 0.45 * r());
    return Math.max(minh, Math.min(1, v * amp));
  });
}

type BarsProps = { levels: number[]; color: string; w: number; gap: number; h: number };

const Bars = memo(function Bars({ levels, color, w, gap, h }: BarsProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: h }}>
      {levels.map((v, i) => (
        <View key={i} style={{ width: w, height: Math.max(3, Math.round(h * v)), borderRadius: w / 2, backgroundColor: color, marginRight: gap }} />
      ))}
    </View>
  );
});

/** Static mini waveform (recorder rows). */
export function MiniWave({ levels, color, w = 3, gap = 2.2, h = 12 }: { levels: number[]; color: string; w?: number; gap?: number; h?: number }) {
  return <Bars levels={levels} color={color} w={w} gap={gap} h={h} />;
}

/**
 * Alarm waveform. Full motion: bars move at ~12 fps while `active`.
 * Reduce Motion: static snapshot with a gentle opacity fade only.
 * `split` adds the cyan/magenta RGB-split duplicates (snooze 2–3).
 */
export function Waveform({
  n = 36,
  seed,
  amp,
  spiky,
  color,
  split,
  active,
  reduceMotion,
  h = 40,
}: {
  n?: number;
  seed: number;
  amp: number;
  spiky: boolean;
  color: string;
  split: boolean;
  active: boolean;
  reduceMotion: boolean;
  h?: number;
}) {
  const base = useMemo(() => barShape(n, seed, amp, spiky), [n, seed, amp, spiky]);
  const [t, setT] = useState(0);
  const fade = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (!active || reduceMotion) return;
    const id = setInterval(() => setT((x) => x + 1), 83); // ~12 fps
    return () => clearInterval(id);
  }, [active, reduceMotion]);

  useEffect(() => {
    if (!(active && reduceMotion)) {
      fade.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(fade, { toValue: 0.6, duration: 1400, useNativeDriver: ND }),
        Animated.timing(fade, { toValue: 1, duration: 1400, useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, reduceMotion, fade]);

  const levels = useMemo(() => {
    if (!active || reduceMotion || t === 0) return base;
    const r = rng(t * 7 + seed);
    return base.map((v, i) => {
      const wob = 0.55 + 0.45 * Math.abs(Math.sin(t * 0.35 + i * 0.6));
      return Math.max(0.1, Math.min(1, v * wob * (spiky ? 0.7 + 0.5 * r() : 0.85 + 0.25 * r())));
    });
  }, [active, reduceMotion, t, base, seed, spiky]);

  return (
    <Animated.View style={{ height: h, opacity: fade }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {split && (
        <>
          <View style={{ position: 'absolute', transform: [{ translateX: -3 }, { translateY: 1 }] }}>
            <Bars levels={levels} color="#00F0FF" w={5} gap={4} h={h} />
          </View>
          <View style={{ position: 'absolute', transform: [{ translateX: 3 }, { translateY: -1 }] }}>
            <Bars levels={levels} color="#FF00D4" w={5} gap={4} h={h} />
          </View>
        </>
      )}
      <Bars levels={levels} color={color} w={5} gap={4} h={h} />
    </Animated.View>
  );
}
