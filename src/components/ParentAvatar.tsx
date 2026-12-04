import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Mood, Who } from '@/lib/types';

/** Original emoji-style blob faces, ported 1:1 from the design's lib.py face(). viewBox 200×200. */
const INK = '#1D1018';
const SKIN: Record<Who, string> = { dad: '#FFD84D', mom: '#FFE56B', grandma: '#FFE9A0', guardian: '#FFCC33', grandpa: '#FFE3A0', sprout: '#FFD84D' };

function Features({ mood }: { mood: Mood }) {
  const ry = { sweet: 13, gentle: 13, firm: 11, angry: 8 }[mood];
  const py = { sweet: 1, gentle: 0, firm: 2, angry: 1 }[mood];
  const bop = { sweet: 0.5, gentle: 0.45, firm: 0.3, angry: 0.7 }[mood];
  return (
    <>
      <Ellipse cx={62} cy={146} rx={12} ry={8} fill="#FF5C7A" opacity={bop} />
      <Ellipse cx={138} cy={146} rx={12} ry={8} fill="#FF5C7A" opacity={bop} />
      <Ellipse cx={76} cy={116} rx={15} ry={ry} fill="#fff" />
      <Ellipse cx={124} cy={116} rx={15} ry={ry} fill="#fff" />
      <Circle cx={76} cy={116 + py} r={7} fill={INK} />
      <Circle cx={124} cy={116 + py} r={7} fill={INK} />
      <Circle cx={78} cy={114 + py} r={2.2} fill="#fff" />
      <Circle cx={126} cy={114 + py} r={2.2} fill="#fff" />
      {mood === 'sweet' && <Path d="M56 88Q75 76 92 88M108 88Q125 76 144 88" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
      {mood === 'gentle' && <Path d="M56 90Q75 80 92 90M108 90Q125 80 144 90" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
      {mood === 'firm' && <Path d="M56 92L94 86M106 86L144 92" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />}
      {mood === 'angry' && <Path d="M52 78L94 98M148 78L106 98" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />}
      <Path d="M96 130q-4 10 4 12q8 -2 4 -12" fill="none" stroke="#C98928" strokeWidth={3} strokeLinecap="round" />
      {mood === 'sweet' && <Path d="M78 150Q100 176 122 150Q100 162 78 150Z" fill="#E23A4C" stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      {mood === 'gentle' && <Path d="M82 156Q100 172 118 156" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
      {mood === 'firm' && (
        <>
          <Path d="M84 160L116 160" stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <Path d="M116 160q5 0 7 5" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === 'angry' && (
        <>
          <Path d="M70 148Q100 132 130 148Q124 186 100 186Q76 186 70 148Z" fill="#3A0810" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <Path d="M76 150Q100 138 124 150L122 162Q100 154 78 162Z" fill="#fff" />
          <Ellipse cx={100} cy={176} rx={13} ry={7} fill="#FF6F91" />
        </>
      )}
      <Path d="M60 104l8 -6" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    </>
  );
}

function Glasses({ kind }: { kind: 'rect' | 'round' }) {
  return (
    <>
      {kind === 'rect' ? (
        <>
          <Rect x={54} y={100} width={44} height={32} rx={8} fill="none" stroke={INK} strokeWidth={4.5} />
          <Rect x={102} y={100} width={44} height={32} rx={8} fill="none" stroke={INK} strokeWidth={4.5} />
        </>
      ) : (
        <>
          <Circle cx={76} cy={116} r={22} fill="none" stroke={INK} strokeWidth={4.5} />
          <Circle cx={124} cy={116} r={22} fill="none" stroke={INK} strokeWidth={4.5} />
        </>
      )}
      <Path d="M98 116h4" stroke={INK} strokeWidth={4} />
      <Path d="M54 116H44M146 116h10" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </>
  );
}

export function ParentAvatar({ who, mood, size }: { who: Who; mood: Mood; size: number }) {
  const skin = SKIN[who];
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {/* hair back */}
      {who === 'mom' && <Ellipse cx={100} cy={112} rx={80} ry={88} fill="#3A2010" />}
      {who === 'grandma' && (
        <>
          <Ellipse cx={100} cy={112} rx={78} ry={86} fill="#D4CFC6" />
          <Circle cx={100} cy={40} r={26} fill="#D4CFC6" stroke="#B8B2A8" strokeWidth={2} />
          <Circle cx={100} cy={40} r={14} fill="#B8B2A8" opacity={0.45} />
        </>
      )}
      {who === 'guardian' && (
        <G fill="#1D1018">
          <Path d="M40 120C42 72 70 64 100 64C130 64 158 72 160 120" />
          <Path d="M40 108C40 96 44 90 52 88L50 128C44 126 40 118 40 108Z" />
          <Path d="M160 108C160 96 156 90 148 88L150 128C156 126 160 118 160 108Z" />
        </G>
      )}
      {who === 'sprout' ? (
        <>
          {/* leaves behind the pot */}
          <Path d="M100 86C100 40 58 36 52 70C70 50 90 58 100 86Z" fill="#3FAE5A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Path d="M100 86C100 32 148 34 152 72C132 50 112 56 100 86Z" fill="#2A7A3E" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Path d="M100 80C108 28 132 24 128 64C118 44 108 52 100 80Z" fill="#3FAE5A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Rect x={48} y={92} width={104} height={92} rx={14} fill={skin} stroke={INK} strokeWidth={4} />
          <Ellipse cx={100} cy={92} rx={58} ry={14} fill={skin} stroke={INK} strokeWidth={4} />
          <Rect x={88} y={176} width={24} height={16} fill="#C98928" stroke={INK} strokeWidth={3} />
        </>
      ) : (
        <>
          <Circle cx={38} cy={126} r={12} fill={skin} />
          <Circle cx={162} cy={126} r={12} fill={skin} />
          <Ellipse cx={100} cy={118} rx={64} ry={70} fill={skin} />
        </>
      )}
      <Features mood={mood} />
      {/* hair front + accessories */}
      {who === 'dad' && (
        <>
          <G fill="#2A1A14">
            <Path d="M34 122C36 10 164 10 166 122C152 84 128 76 100 78C72 76 48 84 34 122Z" />
            <Path d="M34 110C34 98 38 90 50 86L52 130C42 128 34 120 34 110Z" />
            <Path d="M166 110C166 98 162 90 150 86L148 130C158 128 166 120 166 110Z" />
          </G>
          <Glasses kind="rect" />
        </>
      )}
      {who === 'mom' && (
        <>
          <Path d="M36 114C40 12 160 12 164 114C152 78 128 68 100 70C72 68 48 78 36 114Z" fill="#3A2010" />
          <Circle cx={36} cy={138} r={5} fill="#FF2E88" stroke={INK} strokeWidth={1.5} />
          <Circle cx={164} cy={138} r={5} fill="#FF2E88" stroke={INK} strokeWidth={1.5} />
          <Path d="M148 58l14 -6" stroke="#C8FF2E" strokeWidth={5} strokeLinecap="round" />
          <Circle cx={164} cy={50} r={6} fill="#C8FF2E" stroke={INK} strokeWidth={2} />
        </>
      )}
      {who === 'grandma' && (
        <>
          <Path d="M38 114C42 16 158 16 162 114C150 82 126 72 100 74C74 72 50 82 38 114Z" fill="#D4CFC6" />
          <Glasses kind="round" />
          <Circle cx={36} cy={140} r={4.5} fill="#F4F0EA" stroke={INK} strokeWidth={1.5} />
          <Circle cx={164} cy={140} r={4.5} fill="#F4F0EA" stroke={INK} strokeWidth={1.5} />
          <Path d="M70 142Q76 146 70 150" fill="none" stroke="#E0A040" strokeWidth={1.6} opacity={0.7} />
          <Path d="M130 142Q124 146 130 150" fill="none" stroke="#E0A040" strokeWidth={1.6} opacity={0.7} />
        </>
      )}
      {who === 'guardian' && (
        <>
          <Path d="M46 100C52 18 148 18 154 100C140 86 120 82 100 82C80 82 60 86 46 100Z" fill="#FF2E88" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Ellipse cx={100} cy={98} rx={80} ry={15} fill="#FF2E88" stroke={INK} strokeWidth={3} />
          <Circle cx={100} cy={78} r={8} fill="#C8FF2E" stroke={INK} strokeWidth={2} />
        </>
      )}
      {who === 'grandpa' && (
        <>
          <G fill="#C8C2B8">
            <Path d="M34 118C40 22 160 22 166 118C152 86 128 80 100 82C72 80 48 86 34 118Z" />
            <Path d="M34 108C34 98 38 92 50 88L52 126C42 124 34 118 34 108Z" />
            <Path d="M166 108C166 98 162 92 150 88L148 126C158 124 166 118 166 108Z" />
          </G>
          <Glasses kind="rect" />
          <Path d="M72 144Q80 148 72 152" fill="none" stroke="#E0A040" strokeWidth={1.6} opacity={0.7} />
          <Path d="M128 144Q120 148 128 152" fill="none" stroke="#E0A040" strokeWidth={1.6} opacity={0.7} />
        </>
      )}
      {who === 'sprout' && (
        <>
          <Path d="M70 44C70 22 130 22 130 44L128 56C114 48 86 48 72 56Z" fill="#FF2E88" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Rect x={64} y={52} width={72} height={10} rx={3} fill="#FF2E88" stroke={INK} strokeWidth={3} />
          <Circle cx={100} cy={36} r={7} fill="#C8FF2E" stroke={INK} strokeWidth={2} />
          <Path d="M168 120l18 -8" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Path d="M186 112l8 14M186 112l8 -6" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      {mood === 'angry' && (
        <G stroke="#FF1F3D" strokeWidth={5} strokeLinecap="round" fill="none">
          <Path d="M148 28l10 10M158 28l-10 10" />
          <Path d="M154 18v8M154 38v8M142 32h8M162 32h8" />
        </G>
      )}
    </Svg>
  );
}
