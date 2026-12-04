import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { C } from '@/lib/theme';
import { ND } from '@/lib/useReduceMotion';

type Props = {
  children: string;
  /** Static RGB-split offset in pt (1.5 / 3 / 6 / 10 per level). */
  offset: number;
  /** Extra px added during a burst (0 = no jitter). */
  burst?: number;
  /** ms between bursts (>= 1200 keeps us well under 3 flashes/s). */
  interval?: number;
  reduceMotion: boolean;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  numberOfLines?: number;
};

/**
 * Three stacked <Text> layers: cyan (offset left/down), magenta (right/up), main on top.
 * Full motion: short 120 ms offset bursts every `interval` ms. Reduce Motion: fixed offset, no jitter.
 */
export function GlitchText({ children, offset, burst = 0, interval = 1500, reduceMotion, style, containerStyle, numberOfLines }: Props) {
  const k = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (reduceMotion || burst <= 0) {
      k.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(interval - 240),
        Animated.timing(k, { toValue: 1, duration: 60, easing: Easing.linear, useNativeDriver: ND }),
        Animated.timing(k, { toValue: -0.5, duration: 60, useNativeDriver: ND }),
        Animated.timing(k, { toValue: 0.8, duration: 60, useNativeDriver: ND }),
        Animated.timing(k, { toValue: 0, duration: 60, useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, burst, interval, k]);

  const o = Animated.add(offset, Animated.multiply(k, burst));
  const neg = Animated.multiply(o, -1);
  const small = Animated.multiply(o, 0.35);
  const smallNeg = Animated.multiply(o, -0.35);

  return (
    <View style={containerStyle}>
      <Animated.Text
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no"
        numberOfLines={numberOfLines}
        style={[style, styles.layer, { color: C.cyan, transform: [{ translateX: neg }, { translateY: small }] }]}
      >
        {children}
      </Animated.Text>
      <Animated.Text
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no"
        numberOfLines={numberOfLines}
        style={[style, styles.layer, { color: C.magenta, transform: [{ translateX: o }, { translateY: smallNeg }] }]}
      >
        {children}
      </Animated.Text>
      <Text style={style} numberOfLines={numberOfLines}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0, right: 0 },
});
