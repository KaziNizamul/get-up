import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { C, F } from '@/lib/theme';

function points(n: number, r1: number, r2: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = (Math.PI * i) / n;
    pts.push(`${(55 + r * Math.sin(a)).toFixed(1)},${(55 - r * Math.cos(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Spiky starburst sticker with centred Archivo Black text (design: burst_sticker). */
export function Starburst({
  text,
  size,
  fill,
  n = 14,
  fontSize = 20,
  style,
  textStyle,
}: {
  text: string;
  size: number;
  fill: string;
  n?: number;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 110 110" style={{ position: 'absolute' }}>
        <Polygon points={points(n, 50, 38)} fill={fill} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      </Svg>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 }}>
        <Text style={[{ fontFamily: F.chunk, fontSize, lineHeight: fontSize, color: C.ink, textAlign: 'center' }, textStyle]}>{text}</Text>
      </View>
    </View>
  );
}
