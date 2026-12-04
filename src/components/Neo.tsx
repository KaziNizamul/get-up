import type { ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { C, F, hardShadow } from '@/lib/theme';

/** Neo-brutalist card: 2.5pt ink border + hard shadow. */
export function Card({ children, style, shadow = 4 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; shadow?: number }) {
  return <View style={[{ backgroundColor: C.paper, borderWidth: 2.5, borderColor: C.ink, borderRadius: 20 }, hardShadow(shadow, shadow), style]}>{children}</View>;
}

type BtnProps = PressableProps & {
  label: string;
  sub?: string;
  bg?: string;
  color?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  font?: 'ui' | 'chunk';
};

/** Chunky button with a press-in "squash" (shadow collapses), ≥44pt tall. */
export function NeoButton({ label, sub, bg = C.pink, color = C.ink, height = 52, style, labelStyle, font = 'chunk', ...rest }: BtnProps) {
  return (
    <Pressable accessibilityRole="button" {...rest} style={style}>
      {({ pressed }) => (
        <View
          style={[
            {
              height,
              borderRadius: 18,
              borderWidth: 2.5,
              borderColor: C.ink,
              backgroundColor: bg,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 10,
              opacity: rest.disabled ? 0.5 : 1,
            },
            pressed ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : hardShadow(3, 3),
          ]}
        >
          <Text
            style={[
              font === 'chunk' ? { fontFamily: F.chunk, fontSize: 18, letterSpacing: -0.2 } : { fontSize: 20, fontWeight: '800' },
              { color, textAlign: 'center' },
              labelStyle,
            ]}
          >
            {label}
          </Text>
          {sub ? <Text style={{ fontSize: 11, fontWeight: '700', opacity: 0.75, color }}>{sub}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ text, bg = '#fff', color = C.ink, style, height = 26, fontSize = 12 }: { text: string; bg?: string; color?: string; style?: StyleProp<ViewStyle>; height?: number; fontSize?: number }) {
  return (
    <View style={[{ height, borderRadius: 999, borderWidth: 2, borderColor: C.ink, backgroundColor: bg, paddingHorizontal: 10, justifyContent: 'center', alignSelf: 'flex-start' }, style]}>
      <Text style={{ fontSize, fontWeight: '800', letterSpacing: 0.3, color, textTransform: 'uppercase' }}>{text}</Text>
    </View>
  );
}

export function FaceDot({ children, bg, size }: { children: ReactNode; bg: string; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderWidth: 2.5, borderColor: C.ink, overflow: 'hidden', alignItems: 'center' }}>
      <View style={{ marginTop: 2 }}>{children}</View>
    </View>
  );
}
