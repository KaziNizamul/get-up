import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { Stage } from '@/lib/types';

const I = '#17102B';

/** The cursed alarm clock sticker, ported from lib.py clock(level). viewBox 120×120. */
export function CursedClock({ level, size }: { level: Stage; size: number }) {
  const bell = level < 2 ? '#FFE600' : '#00F0FF';
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Circle cx={26} cy={26} r={16} fill={bell} stroke={I} strokeWidth={4} />
      <Circle cx={94} cy={26} r={16} fill="#FFE600" stroke={I} strokeWidth={4} />
      <Path d="M60 10v10" stroke={I} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={60} cy={68} r={48} fill="#FFF4E6" stroke={I} strokeWidth={5} />
      {level === 0 && (
        <>
          <Circle cx={42} cy={58} r={15} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={78} cy={58} r={15} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={45} cy={61} r={6} fill={I} />
          <Circle cx={75} cy={61} r={6} fill={I} />
          <Path d="M28 84Q60 112 92 84Z" fill={I} />
        </>
      )}
      {level === 1 && (
        <>
          <Circle cx={40} cy={58} r={14} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={80} cy={54} r={18} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={42} cy={62} r={6} fill={I} />
          <Circle cx={86} cy={50} r={6} fill={I} />
          <Path d="M62 38L96 32" stroke={I} strokeWidth={4} strokeLinecap="round" />
          <Path d="M26 86Q60 116 94 86Z" fill={I} />
        </>
      )}
      {level === 2 && (
        <>
          <Circle cx={38} cy={58} r={16} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={82} cy={56} r={16} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={46} cy={64} r={7} fill={I} />
          <Circle cx={76} cy={50} r={7} fill={I} />
          <Path d="M22 38L52 46M98 38L68 46" stroke={I} strokeWidth={5} strokeLinecap="round" />
          <Path d="M24 88Q60 124 96 88Z" fill={I} />
        </>
      )}
      {level === 3 && (
        <>
          <Circle cx={34} cy={60} r={17} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={86} cy={60} r={17} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={60} cy={38} r={11} fill="#fff" stroke={I} strokeWidth={3} />
          <Circle cx={30} cy={52} r={7} fill={I} />
          <Circle cx={92} cy={68} r={7} fill={I} />
          <Circle cx={60} cy={42} r={4.5} fill={I} />
          <Path d="M14 40L48 52M106 40L72 52" stroke={I} strokeWidth={6} strokeLinecap="round" />
          <Path d="M20 86Q60 132 100 86Z" fill={I} />
          <Path d="M48 106Q60 128 72 106Z" fill="#FF3B8B" />
        </>
      )}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Rect key={i} x={30 + i * 10} y={level < 3 ? 86 : 84} width={9} height={level < 3 ? 9 : 13} fill="#fff" stroke={I} strokeWidth={1.5} />
      ))}
      <Path d="M34 110l-8 8M86 110l8 8" stroke={I} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
