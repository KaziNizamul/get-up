import { useEffect, useState } from 'react';
import { Animated, Easing, View, type ViewStyle } from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';

import { ND } from '@/lib/useReduceMotion';

const PERIOD = 32 * Math.SQRT2; // horizontal repeat of 16px/16px stripes at -45°

/** Hazard tape (snooze 3). Full motion: slow marquee. Reduce Motion: static. */
export function HazardTape({ width = 480, height = 30, style, animate }: { width?: number; height?: number; style?: ViewStyle; animate: boolean }) {
  const x = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!animate) {
      x.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(x, { toValue: -PERIOD, duration: 2400, easing: Easing.linear, useNativeDriver: ND }));
    loop.start();
    return () => loop.stop();
  }, [animate, x]);

  const w = width + PERIOD * 2;
  const stripes = [];
  for (let i = -2; i * (PERIOD / 2) < w + height; i++) {
    const x0 = i * (PERIOD / 2) * 2;
    stripes.push(<Polygon key={i} points={`${x0},${height} ${x0 + PERIOD / 2},${height} ${x0 + PERIOD / 2 + height},0 ${x0 + height},0`} fill="#000" />);
  }
  return (
    <View
      pointerEvents="none"
      style={[{ width, height, overflow: 'hidden', borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#000' }, style]}
    >
      <Animated.View style={{ transform: [{ translateX: x }] }}>
        <Svg width={w} height={height}>
          <Rect width={w} height={height} fill="#FFE600" />
          {stripes}
        </Svg>
      </Animated.View>
    </View>
  );
}
