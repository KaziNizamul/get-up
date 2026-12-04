import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Polygon, Rect } from 'react-native-svg';

/** Polka dots via an SVG pattern (cheap: one rect). */
export const Dots = memo(function Dots({ color, opacity, size = 22, r = 4 }: { color: string; opacity: number; size?: number; r?: number }) {
  const id = `dots-${color.replace('#', '')}-${size}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" opacity={opacity}>
        <Defs>
          <Pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size * 2}>
            <Circle cx={0} cy={0} r={r} fill={color} />
            <Circle cx={size} cy={0} r={r} fill={color} />
            <Circle cx={size / 2} cy={size} r={r} fill={color} />
            <Circle cx={0} cy={size * 2} r={r} fill={color} />
            <Circle cx={size} cy={size * 2} r={r} fill={color} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
});

/** Sun rays from a centre point (design: sunburst(c1, c2, cx, cy, n)). */
export const Sunburst = memo(function Sunburst({
  c1,
  c2,
  cx,
  cy,
  n,
  width,
  height,
}: {
  c1: string;
  c2: string;
  cx: number;
  cy: number;
  n: number;
  width: number;
  height: number;
}) {
  const r = Math.max(width, height) * 1.5;
  const rays = [];
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n;
    const a1 = (2 * Math.PI * (i + 0.5)) / n;
    rays.push(
      <Polygon
        key={i}
        points={`${cx},${cy} ${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`}
        fill={c2}
      />,
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Rect width={width} height={height} fill={c1} />
        {rays}
      </Svg>
    </View>
  );
});

/** Scanlines overlay (snooze 2–3): 2px dark line every 5px. */
export const Scanlines = memo(function Scanlines() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="scan" patternUnits="userSpaceOnUse" width={4} height={5}>
            <Rect width={4} height={2} fill="rgba(0,0,0,0.10)" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#scan)" />
      </Svg>
    </View>
  );
});
