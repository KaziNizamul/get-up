import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { C, F, hardShadow } from '@/lib/theme';

/** Handwritten marker sticker with a hard shadow (design .stk). Decorative: hidden from VoiceOver. */
export function Sticker({
  text,
  bg = '#fff',
  color = C.ink,
  fontSize = 15,
  borderColor = C.ink,
  font = F.marker,
  style,
  textStyle,
}: {
  text: string;
  bg?: string;
  color?: string;
  fontSize?: number;
  borderColor?: string;
  font?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          backgroundColor: bg,
          borderWidth: 3,
          borderColor,
          borderRadius: 12,
          paddingHorizontal: 9,
          paddingVertical: 5,
          alignSelf: 'flex-start',
        },
        hardShadow(3, 3, C.ink),
        style,
      ]}
    >
      <Text style={[{ fontFamily: font, fontSize, lineHeight: fontSize * 1.12, color, textAlign: 'center' }, textStyle]}>{text}</Text>
    </View>
  );
}

export function Emoji({ ch, size, style }: { ch: string; size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={style}>
      <Text style={{ fontSize: size, lineHeight: size * 1.15 }}>{ch}</Text>
    </View>
  );
}
