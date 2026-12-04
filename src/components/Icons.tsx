import Svg, { Circle, Path, Rect } from 'react-native-svg';

export const MicIcon = ({ color = '#fff', size = 24 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
    <Rect x={9} y={3} width={6} height={12} rx={3} fill={color} />
    <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Svg>
);
export const PlayIcon = ({ color = '#17102B', size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 4.5v15l13-7.5z" fill={color} />
  </Svg>
);
export const PauseIcon = ({ color = '#17102B', size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={6} y={4.5} width={4} height={15} rx={1.5} fill={color} />
    <Rect x={14} y={4.5} width={4} height={15} rx={1.5} fill={color} />
  </Svg>
);
export const StopIcon = ({ color = '#fff', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={5} y={5} width={14} height={14} rx={3} fill={color} />
  </Svg>
);
export const CheckIcon = ({ color = '#17102B', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 12.5l5 5L20 6.5" />
  </Svg>
);
export const Chevron = ({ color = '#17102B', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 4l8 8-8 8" />
  </Svg>
);
export const ShareIcon = ({ color = '#fff', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </Svg>
);
export const DragHandle = ({ color = '#17102B' }) => (
  <Svg width={22} height={16} viewBox="0 0 22 16" stroke={color} strokeWidth={3} strokeLinecap="round">
    <Path d="M2 2h18M2 8h18M2 14h18" />
  </Svg>
);
export const RecDot = ({ size = 10 }) => (
  <Svg width={size + 4} height={size + 4} viewBox="0 0 14 14">
    <Circle cx={7} cy={7} r={5} fill="#FF2E88" stroke="#17102B" strokeWidth={2} />
  </Svg>
);
export const XIcon = ({ color = '#17102B', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
    <Path d="M5 5l14 14M19 5L5 19" />
  </Svg>
);
