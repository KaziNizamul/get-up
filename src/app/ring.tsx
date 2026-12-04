import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dots, Scanlines, Sunburst } from '@/components/Backgrounds';
import { CursedClock } from '@/components/CursedClock';
import { GlitchText } from '@/components/GlitchText';
import { HazardTape } from '@/components/HazardTape';
import { MoodMeter } from '@/components/MoodMeter';
import { ParentAvatar } from '@/components/ParentAvatar';
import { Starburst } from '@/components/Starburst';
import { Emoji, Sticker } from '@/components/Sticker';
import { Waveform } from '@/components/Waveform';
import { COMEBACK_WRAP, pickComeback, type Comeback } from '@/lib/comebacks';
import { angryCaption, snoozeWord, SNOOZE_SUB, TONE_SCRIPT } from '@/lib/copy';
import { cancelIds, getPermissionState, scheduleSnooze } from '@/lib/notifications';
import { useAlarms } from '@/lib/store';
import { sourceForTone, toneForStage } from '@/lib/takes';
import { C, F, hardShadow } from '@/lib/theme';
import { addMinutes, clockText, dateChip, SNOOZE_MINUTES } from '@/lib/time';
import type { Alarm, Mood, Stage, Tone } from '@/lib/types';
import { ND, useReduceMotion } from '@/lib/useReduceMotion';
import { IS_E2E, SHOW_DEV } from '@/lib/e2e';

const DW = 393;
const DH = 852;
const MOODS: Mood[] = ['sweet', 'gentle', 'firm', 'angry'];
const VOLUME = [0.6, 0.75, 0.9, 1];

const abs = (s: ViewStyle): ViewStyle => ({ position: 'absolute', ...s });

/** Looping animation helper that respects Reduce Motion. */
function useLoop(make: (v: Animated.Value) => Animated.CompositeAnimation, on: boolean) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!on) {
      v.setValue(0);
      return;
    }
    const a = Animated.loop(make(v));
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  return v;
}

const seq = (v: Animated.Value, steps: number[], ms: number) =>
  Animated.sequence(steps.map((to) => Animated.timing(v, { toValue: to, duration: ms, easing: Easing.linear, useNativeDriver: ND })));

function Background({ stage, W, H, cx, cy }: { stage: Stage; W: number; H: number; cx: number; cy: number }) {
  if (stage === 0)
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFD9E6' }]}>
        <Dots color={C.pink} opacity={0.22} size={24} r={5} />
      </View>
    );
  const cfg = { 1: ['#FFD66B', '#FFE08E', 18], 2: ['#FF8A1F', '#FF6A00', 22], 3: ['#FF2A1F', '#FF00A8', 26] }[stage] as [string, string, number];
  return <Sunburst c1={cfg[0]} c2={cfg[1]} n={cfg[2]} cx={cx} cy={cy} width={W} height={H} />;
}

function Wob({ children, style, deg, stage, wobble }: { children: ReactNode; style: ViewStyle; deg: number; stage: Stage; wobble: Animated.Value }) {
  const rotate = stage === 2 ? wobble.interpolate({ inputRange: [-1, 1], outputRange: [`${deg - 3}deg`, `${deg + 3}deg`] }) : `${deg}deg`;
  return (
    <Animated.View style={[abs({ zIndex: 20, ...style }), { transform: [{ rotate }] } as object]} pointerEvents="none">
      {children}
    </Animated.View>
  );
}

/** Stage 0 "calling" sticker. Short first names keep the 2-line design; long ones go 3 lines so the sticker never grows over the avatar ring. */
function callerText(l: string) {
  const first = l.split(' ')[0];
  if (first.length <= 3) return `${l} calling…\nfor real 📞`;
  return `${first.length > 11 ? `${first.slice(0, 11)}…` : first}\ncalling…\nfor real 📞`;
}

function StageStickers({ stage, label, wobble, shake }: { stage: Stage; label: string; wobble: Animated.Value; shake: Animated.Value }) {
  const l = label.toLowerCase();
  if (stage === 0)
    return (
      <>
        <Wob stage={stage} wobble={wobble} style={{ left: 8, top: 200 }} deg={-8}>
          <CursedClock level={0} size={92} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ right: 12, top: 202 }} deg={6}>
          <Sticker text={callerText(l)} bg={C.lime} fontSize={14} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 318, top: 270 }} deg={10}>
          <Emoji ch="✨" size={32} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 18, top: 300 }} deg={-12}>
          <Emoji ch="🫶" size={34} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ right: 12, top: 316 }} deg={-4}>
          <Sticker text={'up before the\nsun. again.'} fontSize={12} />
        </Wob>
      </>
    );
  if (stage === 1)
    return (
      <>
        <Wob stage={stage} wobble={wobble} style={{ left: 6, top: 200 }} deg={-8}>
          <CursedClock level={1} size={94} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ right: 10, top: 202 }} deg={5}>
          <Sticker text={'snoozing,\nhuh 🤨'} fontSize={14} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 320, top: 272 }} deg={-20}>
          <Emoji ch="☝️" size={38} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ right: 14, top: 322 }} deg={4}>
          <Sticker text="(don't test me)" bg={C.lime} fontSize={11} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 20, top: 306 }} deg={-10}>
          <Emoji ch="👀" size={32} />
        </Wob>
      </>
    );
  if (stage === 2)
    return (
      <>
        <Wob stage={stage} wobble={wobble} style={{ left: 4, top: 196 }} deg={-10}>
          <CursedClock level={2} size={98} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 272, top: 184 }} deg={10}>
          <Starburst text={'UP.\nNOW.'} size={104} fill={C.cyan} fontSize={20} n={12} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 14, top: 298 }} deg={-18}>
          <Emoji ch="☕" size={44} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 332, top: 286 }} deg={18}>
          <Emoji ch="☝️" size={40} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ right: 14, top: 326 }} deg={6}>
          <Sticker text="one… two…" bg={C.hazard} borderColor="#000" fontSize={16} />
        </Wob>
        <Wob stage={stage} wobble={wobble} style={{ left: 8, top: 346 }} deg={-5}>
          <Sticker text="they.exe 74% ▓▓▓░" fontSize={11} />
        </Wob>
      </>
    );
  const sh = { transform: [{ translateX: Animated.multiply(shake, 3) }, { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-2deg', '2deg'] }) }] };
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 20 }, sh as object]} pointerEvents="none">
      <Wob stage={stage} wobble={wobble} style={{ left: 4, top: 200, zIndex: 22 }} deg={-14}>
        <CursedClock level={3} size={96} />
      </Wob>
      <Wob stage={stage} wobble={wobble} style={{ left: 14, top: 308 }} deg={-14}>
        <Emoji ch="📵" size={36} />
      </Wob>
      <Wob stage={stage} wobble={wobble} style={{ left: 338, top: 312 }} deg={12}>
        <Emoji ch="💀" size={30} />
      </Wob>
      <Wob stage={stage} wobble={wobble} style={{ left: 4, top: 352, zIndex: 26 }} deg={-6}>
        <Sticker text={'KID.EXE HAS\nSTOPPED WORKING'} bg={C.cyan} fontSize={10} />
      </Wob>
      <Wob stage={stage} wobble={wobble} style={{ right: 10, top: 352, zIndex: 26 }} deg={6}>
        <Sticker text={'L + ratio\n+ still in bed'} bg={C.magenta} color="#000" borderColor="#000" fontSize={10} />
      </Wob>
    </Animated.View>
  );
}

/**
 * Captions follow the TONE that is playing (the user can reorder the escalation list); the card's look follows the
 * snooze STAGE. Stage flourishes ("Five minutes already…", "one… two…", the snooze-3 meltdown line) only appear
 * when the tone matches what they say; otherwise the tone's plain script is shown in the stage's styling.
 */
type CapKind = 'hey' | 'five' | 'counting' | 'meltdown' | 'plain';
function captionKind(tone: Tone, stage: Stage): CapKind {
  if (stage === 0 && tone === 'sweet') return 'hey';
  if (stage === 1 && tone === 'sweet') return 'five';
  if (stage === 2 && tone === 'firm') return 'counting';
  if (stage === 3 && tone === 'angry') return 'meltdown';
  return 'plain';
}

function Caption({ stage, tone, time, count, rm }: { stage: Stage; tone: Tone; time: string; count: number; rm: boolean }) {
  const chunk = { fontFamily: F.chunk, textAlign: 'center' as const };
  const kind = captionKind(tone, stage);
  if (kind === 'plain') {
    const col = ['#17102B', '#17102B', '#fff', '#000'][stage];
    const style = stage === 3 ? { fontFamily: F.disp, fontSize: 24, lineHeight: 25, letterSpacing: 0.4, color: col, textAlign: 'center' as const } : [chunk, { fontSize: stage === 1 ? 20 : 22, lineHeight: stage === 2 ? 29 : 27, color: col }];
    return (
      <GlitchText offset={[1.5, 2.5, 3.5, 3][stage]} burst={[0, 1, 3, 5][stage]} interval={stage >= 2 ? 1200 : 1500} reduceMotion={rm} style={style}>
        {stage === 3 ? TONE_SCRIPT[tone].toUpperCase() : TONE_SCRIPT[tone]}
      </GlitchText>
    );
  }
  if (kind === 'hey')
    return (
      <View style={{ alignItems: 'center' }}>
        <Text style={[chunk, { fontSize: 22, lineHeight: 28, color: C.ink }]}>Hey sweetie,</Text>
        <GlitchText offset={1.5} reduceMotion={rm} style={[chunk, { fontSize: 22, lineHeight: 28, color: C.ink }]}>
          time to get up.
        </GlitchText>
      </View>
    );
  if (kind === 'five')
    return (
      <View style={{ alignItems: 'center' }}>
        <Text style={[chunk, { fontSize: 20, lineHeight: 27, color: C.ink }]}>Five minutes already…</Text>
        <GlitchText offset={2.5} burst={1} interval={1500} reduceMotion={rm} style={[chunk, { fontSize: 20, lineHeight: 27, color: C.ink }]}>
          Come on, time to get up.
        </GlitchText>
      </View>
    );
  if (kind === 'counting')
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[chunk, { fontSize: 22, lineHeight: 29, color: '#fff' }]}>I said </Text>
          <GlitchText offset={3.5} burst={3} interval={1200} reduceMotion={rm} style={[chunk, { fontSize: 22, lineHeight: 29, color: C.hazard }]}>
            get UP.
          </GlitchText>
        </View>
        <Text style={[chunk, { fontSize: 22, lineHeight: 29, color: '#fff' }]}>
          I&apos;m counting… <Text style={{ color: C.cyan }}>one… two…</Text>
        </Text>
      </View>
    );
  const disp = { fontFamily: F.disp, fontSize: 24, lineHeight: 25, letterSpacing: 0.4, color: '#000', textAlign: 'center' as const };
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={disp}>IT&apos;S {time}. {snoozeWord(count)} SNOOZES??</Text>
      <Text style={disp}>YOU&apos;RE COOKED.</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <GlitchText offset={3} burst={5} interval={1200} reduceMotion={rm} style={disp}>
          GET. UP.
        </GlitchText>
        <Text style={disp}> NOW!</Text>
      </View>
    </View>
  );
}

/** Snooze 3 name tag: "(LOVES U ❤️)" only fits short names (4 chars or fewer); longer names get just the heart. */
/**
 * Font size for the full snooze 3 tag "NAME (LOVES U ❤️)" (names ≤4 chars) so it stays on one line inside the 134pt tag
 * (128pt between the 3pt borders, padding 1/0). iOS also shrinks via adjustsFontSizeToFit; react-native-web can't, so size it here.
 * Archivo Black advances at 12px, measured in Chrome: "DAD (LOVES U ❤️)" = 117.7, "MAMA (LOVES U ❤️)" = 131.6, suffix = 90.25.
 */
const TAG3_W: [RegExp, number][] = [[/I/, 4.67], [/W/, 12], [/M/, 11.33], [/[GHKNOQU]/, 10], [/[ABCDRVXY]/, 9.34], [/[EPSTZ]/, 8.67], [/[FJL0-9]/, 8]];
function tag3Size(label: string) {
  const w = [...label.toUpperCase()].reduce((t, ch) => t + (TAG3_W.find(([re]) => re.test(ch))?.[1] ?? 9), 0);
  return Math.min(12, Math.floor(((12 * 126) / (w + 90.25)) * 2) / 2);
}

/**
 * Labels that already carry the sentiment get no suffix (Designer, QA #17): one containing "LOVES U" (any case) or
 * ending in an emoji, e.g. a guardian literally named "Dad (loves u ❤️)". Shown as-is, with the normal truncation.
 */
const AS_IS = (label: string) => /loves u/i.test(label) || /\p{Extended_Pictographic}\uFE0F?\)?\s*$/u.test(label);

function nameTag3(label: string) {
  const L = label.toUpperCase();
  if (AS_IS(label)) return L;
  return tag3Full(label) ? `${L} (LOVES U ❤️)` : `${L} ❤️`;
}

/** Snooze 3 tag gets the full "(LOVES U ❤️)" suffix: short names (4 chars or fewer) not shown as-is. */
function tag3Full(label: string) {
  return label.length <= 4 && !AS_IS(label);
}

function captionLabel(tone: Tone, stage: Stage, time: string, count: number) {
  const kind = captionKind(tone, stage);
  if (kind === 'hey') return 'Hey sweetie, time to get up.';
  if (kind === 'five') return 'Five minutes already… Come on, time to get up.';
  if (kind === 'counting') return "I said get UP. I'm counting… one… two…";
  if (kind === 'meltdown') return angryCaption(time, count);
  return TONE_SCRIPT[tone];
}

function Buttons({ stage, comeback, onSnooze, onDismiss, style }: { stage: Stage; comeback: Comeback; onSnooze: () => void; onDismiss: () => void; style?: ViewStyle }) {
  const base: ViewStyle = { height: 68, borderWidth: 2.5, borderColor: C.ink, borderRadius: 18, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={[abs({ left: 20, top: 708, width: 353, height: 68, flexDirection: 'row', gap: 12, zIndex: 45 }), style]}>
      <Pressable testID="ring-snooze" onPress={onSnooze} accessibilityRole="button" accessibilityLabel="Snooze" accessibilityHint="Snoozes the alarm. It will ring again soon." style={{ flex: 1 }}>
        {({ pressed }) => (
          <View style={[base, { backgroundColor: '#fff' }, pressed ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : hardShadow(3, 3)]}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink, lineHeight: 22 }}>Snooze</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', opacity: 0.75, color: C.ink }}>{SNOOZE_SUB[stage]}</Text>
          </View>
        )}
      </Pressable>
      <Pressable
        testID="ring-dismiss"
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={stage === 0 ? "I'm Up" : 'Stop alarm'}
        // VoiceOver reads only "Stop alarm" (design NOTES: don't announce the joke line). E2E builds expose the comeback
        // as the accessibility value so Maestro can assert it; dev and store builds don't.
        accessibilityValue={IS_E2E && stage !== 0 ? { text: comeback } : undefined}
        accessibilityHint={stage === 0 ? 'Stops the alarm' : undefined}
        style={{ flex: 1.25 }}
      >
        {({ pressed }) => (
          <View style={[base, { backgroundColor: C.lime, paddingHorizontal: 8 }, pressed ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : hardShadow(3, 3)]}>
            {stage === 0 ? (
              <>
                <Text style={{ fontSize: 23, fontWeight: '800', letterSpacing: -0.3, color: '#000', lineHeight: 26 }}>I&apos;m Up ☀️</Text>
                <Text style={{ fontSize: 11, fontWeight: '700', opacity: 0.75, color: '#000' }}>stops the lecture. proves growth.</Text>
              </>
            ) : (
              <>
                <Text
                  testID="ring-comeback"
                  numberOfLines={2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, textAlign: 'center', lineHeight: 21, color: '#000' }}
                >
                  {COMEBACK_WRAP[comeback] ?? comeback}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', opacity: 0.75, lineHeight: 12, color: '#000' }}>stops the alarm</Text>
              </>
            )}
          </View>
        )}
      </Pressable>
    </View>
  );
}

const SN_BG = ['#FFD9E6', '#FFE9A8', '#FFB066', '#FF6B5B'];
const SN_DOT = ['#FF2E88', '#FF8A1F', '#FF2A1F', '#FF00A8'];
const SN_DOT_OP = [0.22, 0.22, 0.18, 0.2];
const SN_AV_BG = ['#FFC2D9', '#FFE9A8', '#FFC21A', '#FFE600'];
const SN_AV_ROT = [0, 0, -2, 4];
const SN_TONE_POS: Record<Tone, number> = { sweet: 10, firm: 66, angry: 94 };
const SN_TONE_FACE: Record<Tone, string> = { sweet: '🙂', firm: '😠', angry: '🤬' };

/** Label-independent stickers for the snoozed screen (no guardian name inside, so long names can't break them). */
function SnoozedStickers({ v }: { v: number }) {
  const pin = (style: ViewStyle, deg: number, child: ReactNode) => (
    <View style={[abs({ zIndex: 4, ...style }), { transform: [{ rotate: `${deg}deg` }] } as object]} pointerEvents="none">
      {child}
    </View>
  );
  if (v === 0) return pin({ left: 12, top: 392 }, -6, <Sticker text={"they're patient.\nfor now."} bg={C.lime} fontSize={11} />);
  if (v === 1)
    return (
      <>
        {pin({ left: 14, top: 392 }, -6, <Sticker text={'they wrote\nit down 📝'} fontSize={11} />)}
        {pin({ left: 336, top: 378 }, 8, <Emoji ch="👀" size={36} />)}
      </>
    );
  if (v === 2)
    return (
      <>
        {pin({ left: 10, top: 386 }, -4, <Sticker text={'they.exe\nloading… ▓▓░'} bg={C.cyan} fontSize={11} />)}
        {pin({ left: 330, top: 372 }, 14, <Emoji ch="☝️" size={38} />)}
        {pin({ left: 276, top: 428 }, 6, <Sticker text="one… two…" bg={C.hazard} borderColor="#000" fontSize={12} />)}
      </>
    );
  return (
    <>
      {pin({ left: 10, top: 384 }, -4, <Sticker text={"it's not\na drill"} bg={C.cyan} fontSize={11} />)}
      {pin({ left: 326, top: 370 }, 10, <Emoji ch="💢" size={38} />)}
      {pin({ left: 252, top: 424 }, 6, <Sticker text={'kid.exe stopped\nworking'} bg={C.magenta} color="#000" borderColor="#000" fontSize={11} />)}
    </>
  );
}

/**
 * Snoozed countdown (design 09). Same 393×852 canvas as the ring screens. The look follows the snooze COUNT
 * (v = min(3, count)); the NEXT UP card shows the TONE that will play next (reorder-safe).
 */
function Snoozed({ alarm, count, until, notifOff, onRingNow, onDismiss }: { alarm: Alarm; count: number; until: number; notifOff: boolean; onRingNow: () => void; onDismiss: () => void }) {
  const rm = useReduceMotion();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  const v = Math.min(3, count);
  const nextTone = toneForStage(alarm, count + 1);
  const label = alarm.label;

  const s = Math.min(W / DW, H / DH);
  const offX = (W - DW * s) / 2;
  const offY = (H - DH * s) / 2;
  const btnH = 68;
  const btnTop = Math.min(offY + 708 * s, H - Math.max(insets.bottom, 8) - btnH);

  // VoiceOver hears the remaining time at 15 s granularity instead of every tick.
  const spoken = Math.ceil(left / 15) * 15;
  const groupLabel = `${Math.floor(spoken / 60)} minutes ${spoken % 60} seconds until ${label} calls back. Next: ${nextTone}.`;
  const gOff = [1.5, 3, 6, 10][v];
  const barW = 353 - 28 - 5; // card inner width minus the bar's own borders
  const pct = SN_TONE_POS[nextTone] / 100;
  const legend = { fontFamily: F.chunk, fontSize: 10.5, letterSpacing: 0.8, color: C.ink };

  return (
    <View style={{ flex: 1, backgroundColor: SN_BG[v] }}>
      <StatusBar style="dark" />
      <View style={StyleSheet.absoluteFill}>
        <Dots color={SN_DOT[v]} opacity={SN_DOT_OP[v]} size={24} r={5} />
      </View>
      <View style={{ position: 'absolute', left: offX, top: offY, width: DW, height: DH, transform: [{ scale: s }], transformOrigin: 'top left' } as object}>
        {v === 3 && <HazardTape animate={false} width={DW + 80} height={18} style={abs({ left: -40, top: 54, zIndex: 0, transform: [{ rotate: '-1.5deg' }] })} />}

        {/* headline */}
        <View style={abs({ left: 20, width: 353, top: 88, alignItems: 'center', zIndex: 3 })} accessible accessibilityRole="header" accessibilityLabel={`Snoozed. ${label} noticed.`}>
          <Text style={{ fontFamily: F.chunk, fontSize: 28, lineHeight: 32, letterSpacing: -0.4, color: C.ink, textAlign: 'center' }}>Snoozed.</Text>
          <View style={{ flexDirection: 'row', maxWidth: 353 }}>
            <Text numberOfLines={1} ellipsizeMode="tail" style={{ flexShrink: 1, fontFamily: F.chunk, fontSize: 28, lineHeight: 32, letterSpacing: -0.4, color: C.ink }}>
              {label}
            </Text>
            <Text numberOfLines={1} style={{ flexShrink: 0, fontFamily: F.chunk, fontSize: 28, lineHeight: 32, letterSpacing: -0.4, color: C.ink }}>{'\u00A0'}noticed.</Text>
          </View>
        </View>

        {/* countdown */}
        <View
          style={abs({ left: 0, width: DW, top: 166, alignItems: 'center', zIndex: 3, transform: [{ rotate: `${[0, -1, -2, -3][v]}deg` }] })}
          accessible
          accessibilityLabel={groupLabel}
        >
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <GlitchText
              offset={gOff}
              burst={[0, 1, 3, 5][v]}
              interval={1500}
              reduceMotion={rm}
              style={{ fontFamily: F.disp, fontSize: 128, lineHeight: 128, letterSpacing: 1, color: C.ink, textAlign: 'center', fontVariant: ['tabular-nums'] }}
            >
              {`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
            </GlitchText>
          </View>
        </View>
        <View style={abs({ left: 20, width: 353, top: 302, alignItems: 'center', zIndex: 3 })} pointerEvents="none">
          <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>until {label} calls back</Text>
        </View>
        {notifOff && (
          <View style={abs({ left: 20, width: 353, top: 324, alignItems: 'center', zIndex: 3 })} pointerEvents="none">
            <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>Notifications off. Keep this screen open.</Text>
          </View>
        )}

        {/* parent avatar */}
        <View style={abs({ left: 136, top: 346, width: 122, height: 122, borderRadius: 61, backgroundColor: SN_AV_BG[v], borderWidth: 4, borderColor: '#000', overflow: 'hidden', alignItems: 'center', zIndex: 3, transform: [{ rotate: `${SN_AV_ROT[v]}deg` }] })} pointerEvents="none">
          <ParentAvatar who={alarm.who} mood={nextTone} size={114} />
        </View>
        <SnoozedStickers v={v} />

        {/* next tone card */}
        <View
          style={[abs({ left: 20, top: 508, width: 353, height: 156, backgroundColor: '#fff', borderWidth: 2.5, borderColor: C.ink, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, zIndex: 3 }), hardShadow(4, 4, C.ink)]}
          accessible
          accessibilityLabel={`Next up: ${nextTone}`}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ backgroundColor: '#000', borderRadius: 7, paddingHorizontal: 8, height: 20, justifyContent: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: C.lime }}>NEXT UP</Text>
            </View>
            <Text style={{ fontSize: 26, lineHeight: 32, marginTop: -4 }}>{SN_TONE_FACE[nextTone]}</Text>
          </View>
          <View style={{ height: 52, justifyContent: 'center', alignItems: 'flex-start' }}>
            <GlitchText offset={Math.max(1.5, gOff / 2)} burst={[0, 0, 2, 3][v]} interval={1500} reduceMotion={rm} style={{ fontFamily: F.chunk, fontSize: 44, lineHeight: 48, color: C.ink }}>
              {nextTone.toUpperCase()}
            </GlitchText>
          </View>
          <View style={{ height: 14, marginTop: 2 }}>
            <Text style={[legend, abs({ left: 0 })]}>SWEET</Text>
            <Text style={[legend, abs({ left: 0.66 * barW - 30, width: 60 }), { textAlign: 'center' }]}>FIRM</Text>
            <Text style={[legend, abs({ right: 0 })]}>ANGRY</Text>
          </View>
          <View style={{ height: 22, marginTop: 6 }}>
            <LinearGradient
              colors={['#FFB3CF', '#FFD23F', '#FF7A1A', '#FF1F3D']}
              locations={[0, 0.35, 0.65, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: '#000' }}
            />
            <View style={abs({ left: pct * barW - 7 + 2.5, top: -3, width: 14, height: 28, borderRadius: 7, backgroundColor: C.ink, borderWidth: 2, borderColor: '#fff' })} />
          </View>
        </View>

        {SHOW_DEV && (
          <Pressable testID="snoozed-ring-again" onPress={onRingNow} accessibilityRole="button" style={abs({ left: 20, top: 674, width: 353, height: 30, alignItems: 'center', justifyContent: 'center', zIndex: 5 })}>
            <Text style={{ fontWeight: '800', color: C.pinkText, fontSize: 12 }}>DEV: ring again now</Text>
          </Pressable>
        )}
      </View>

      <View style={{ position: 'absolute', left: offX + 20 * s, top: btnTop, width: 353 * s, height: btnH, zIndex: 45 }}>
        <Pressable
          testID="snoozed-dismiss"
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Actually, I'm up. Stops the alarm."
          style={[{ flex: 1, borderRadius: 18, borderWidth: 2.5, borderColor: C.ink, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }, hardShadow(3, 3)]}
        >
          <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.3, color: '#000' }}>Actually, I&apos;m up</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#000', opacity: 0.75 }}>stops the alarm</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function Ring() {
  const params = useLocalSearchParams<{ alarmId?: string; snooze?: string }>();
  const { getAlarm, lastComeback, setLastComeback } = useAlarms();
  const alarm = getAlarm(params.alarmId);
  const rm = useReduceMotion();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // `count` is how many snoozes have happened (it keeps growing past 3); `stage` is the screen look, capped at 3.
  const initial = Math.max(0, Math.min(99, Math.floor(Number(params.snooze ?? 0) || 0)));
  const [count, setCount] = useState(initial);
  const stage = Math.min(3, count) as Stage;
  const [phase, setPhase] = useState<'ringing' | 'snoozed'>('ringing');
  const [until, setUntil] = useState(0);
  const [notifOff, setNotifOff] = useState(false);
  const [comeback, setComeback] = useState<Comeback>(() => pickComeback(lastComeback));
  const snoozeIds = useRef<string[]>([]);
  // Bumped whenever the pending snooze is abandoned (dismiss / ring again), so a late scheduling result gets cancelled.
  const snoozeRun = useRef(0);

  /** Enter a ringing stage. Every snooze screen gets a fresh random comeback, never the same twice in a row (persisted). */
  const enter = (next: number, prevComeback: string | null) => {
    setCount(next);
    setPhase('ringing');
    if (next > 0) {
      const c = pickComeback(prevComeback);
      setComeback(c);
      setLastComeback(c);
    }
  };

  // Persist the comeback picked for the very first screen.
  useEffect(() => {
    if (initial > 0) setLastComeback(comeback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A notification tap while this screen is open changes the params → jump to that snooze.
  const paramKey = `${params.alarmId}:${initial}`;
  const [prevKey, setPrevKey] = useState(paramKey);
  if (paramKey !== prevKey) {
    setPrevKey(paramKey);
    enter(initial, comeback);
  }

  const ringAgain = () => {
    snoozeRun.current += 1;
    cancelIds(snoozeIds.current);
    snoozeIds.current = [];
    enter(count + 1, comeback);
  };

  // ---- audio: snooze count picks the take ----
  const player = useAudioPlayer(null);
  const tone: Tone = alarm ? toneForStage(alarm, stage) : 'sweet';
  const source = useMemo(() => (alarm ? sourceForTone(alarm, tone) : null), [alarm, tone]);
  useEffect(() => {
    if (!source || phase !== 'ringing') {
      player.pause();
      return;
    }
    let cancelled = false;
    (async () => {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix', allowsRecording: false }).catch(() => {});
      if (cancelled) return;
      /* eslint-disable react-hooks/immutability -- expo-audio players are mutable native objects (documented API) */
      player.replace(source);
      player.loop = true;
      player.volume = VOLUME[stage];
      /* eslint-enable react-hooks/immutability */
      player.play();
    })();
    if (Platform.OS !== 'web') {
      if (stage >= 2) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      else Haptics.impactAsync(stage ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    return () => {
      cancelled = true;
      player.pause();
    };
  }, [source, phase, stage, player]);

  // In-app snooze timer (fires just before the backup notification, which it then cancels).
  useEffect(() => {
    if (phase !== 'snoozed') return;
    const id = setTimeout(() => ringAgain(), Math.max(0, until - Date.now() - 1500));
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, until]);

  // ---- animations (all disabled under Reduce Motion) ----
  const fade = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: ND }).start();
  }, [stage, phase, fade]);
  const pulse = useLoop((v) => seq(v, [1, 0], 600), !rm && stage === 0 && phase === 'ringing');
  const wobble = useLoop((v) => seq(v, [1, -1, 0], 400), !rm && stage === 2 && phase === 'ringing');
  const shake = useLoop((v) => seq(v, [1, -1, 0.6, -0.6, 0], 200), !rm && stage === 3 && phase === 'ringing');
  const burst = useLoop((v) => seq(v, [1, 0], 500), !rm && stage === 3 && phase === 'ringing');

  if (!alarm) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.cream }}>
        <Text style={{ fontWeight: '700', color: C.ink }}>No alarm found.</Text>
        <Pressable onPress={() => router.replace('/')} style={{ height: 44, justifyContent: 'center' }}>
          <Text style={{ color: C.pinkText, fontWeight: '800' }}>Go home</Text>
        </Pressable>
      </View>
    );
  }

  const time = clockText(addMinutes(alarm.wake, SNOOZE_MINUTES * count));
  const label = alarm.label;
  const mood = MOODS[stage];

  const snooze = async () => {
    const next = count + 1;
    setUntil(Date.now() + SNOOZE_MINUTES * 60_000);
    setNotifOff(false);
    setPhase('snoozed');
    const run = snoozeRun.current;
    const id = await scheduleSnooze(alarm, next).catch(() => null);
    if (id && snoozeRun.current !== run) cancelIds([id]); // dismissed (or rang again) while this was still being scheduled
    else if (id) snoozeIds.current.push(id);
    else if (Platform.OS !== 'web') setNotifOff((await getPermissionState().catch(() => null))?.state !== 'granted');
  };

  const dismiss = () => {
    player.pause();
    snoozeRun.current += 1;
    cancelIds(snoozeIds.current);
    snoozeIds.current = [];
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  if (phase === 'snoozed') {
    return <Snoozed alarm={alarm} count={count} until={until} notifOff={notifOff} onRingNow={ringAgain} onDismiss={dismiss} />;
  }

  // Design canvas: 393×852 pt, scaled uniformly to fit, centred.
  // Do not clamp with Math.max(s, 0.85): at 375×667 that overflows the height (852*0.85=724).
  // Buttons are drawn in screen space at 68 pt so they don't shrink with the canvas.
  const s = Math.min(W / DW, H / DH);
  const offX = (W - DW * s) / 2;
  const offY = (H - DH * s) / 2;
  const btnW = 353 * s;
  const btnH = 68;
  const btnLeft = offX + 20 * s;
  const btnTop = Math.min(offY + 708 * s, H - Math.max(insets.bottom, 8) - btnH);
  const acx = 196.5;
  const acy = 292;
  const tFs = [80, 84, 88, 92][stage];
  const tCol = ['#17102B', '#17102B', '#fff', '#FFE600'][stage];
  const tRot = [0, -1.5, -3, -6][stage];
  const gOff = [1.5, 3, 6, 10][stage];
  const avBg = ['#FFC2D9', '#FFE9A8', '#FFC21A', '#FFE600'][stage];
  const avRot = [0, 0, -2, 5][stage];
  const capBg = ['#fff', '#fff', '#17102B', '#FFE600'][stage];
  const capRot = [0, -0.5, 1, -1][stage];
  const shakeT = stage === 3 ? [{ translateX: Animated.multiply(shake, 3) }, { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-2deg', '2deg'] }) }] : [];
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const burstScale = burst.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="dark" />
      <Background stage={stage} W={W} H={H} cx={offX + acx * s} cy={offY + (stage === 3 ? 308 : 304) * s} />
      <Animated.View style={{ position: 'absolute', left: offX, top: offY, width: DW, height: DH, opacity: fade, transform: [{ scale: s }], transformOrigin: 'top left' } as object}>
        {stage === 3 && (
          <>
            <HazardTape animate={!rm} style={abs({ left: -40, top: 220, transform: [{ rotate: '-7deg' }] })} />
            <HazardTape animate={!rm} style={abs({ left: -40, top: 286, transform: [{ rotate: '5deg' }] })} />
            {/* Snooze 3 keeps the status badge + date pill (v5) */}
            <View testID="ring-status-badge" style={abs({ left: 20, top: 60, height: 28, borderRadius: 999, borderWidth: 2, borderColor: '#000', backgroundColor: '#000', paddingHorizontal: 10, justifyContent: 'center', zIndex: 30 })}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', letterSpacing: 0.3, color: C.hazard }}>{count > 3 ? `SNOOZE ${count}` : 'SNOOZE 3 / 3'}</Text>
            </View>
            <View testID="ring-date-pill" style={abs({ right: 20, top: 62, height: 26, borderRadius: 14, borderWidth: 2, borderColor: '#000', backgroundColor: '#fff', paddingHorizontal: 10, justifyContent: 'center', zIndex: 30 })}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#000' }}>{dateChip()}</Text>
            </View>
          </>
        )}

        {/* time */}
        {stage === 3 && (
          <Animated.View style={abs({ left: 0, width: DW, top: 88, zIndex: 29, transform: [{ rotate: '-1deg' }, { translateX: 8 }, { translateY: 6 }] })} pointerEvents="none">
            <Text style={{ fontFamily: F.disp, fontSize: tFs, lineHeight: tFs, textAlign: 'center', color: '#000', opacity: 0.35, letterSpacing: 1 }}>{time}</Text>
          </Animated.View>
        )}
        <Animated.View
          style={[abs({ left: 0, width: DW, top: [88, 86, 84, 88][stage], alignItems: 'center', zIndex: 30 }), { transform: [{ rotate: `${tRot}deg` }, ...shakeT] } as object]}
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${label} is calling. It's ${time}.${count ? ` Snooze ${count}${count <= 3 ? ' of 3' : ''}.` : ''}`}
        >
          <GlitchText
            offset={gOff}
            burst={[0, 1, 3, 6][stage]}
            interval={stage >= 2 ? 1200 : 1500}
            reduceMotion={rm}
            style={{ fontFamily: F.disp, fontSize: tFs, lineHeight: tFs, color: tCol, letterSpacing: 1, textAlign: 'center' }}
          >
            {time}
          </GlitchText>
        </Animated.View>

        {/* avatar + rings */}
        <Animated.View style={abs({ left: acx - 100, top: acy - 100, width: 200, height: 200, zIndex: 15, transform: [{ scale: pulseScale }] as unknown as ViewStyle['transform'] })} pointerEvents="none">
          {stage === 0 &&
            [
              [98, 0.5],
              [86, 0.8],
            ].map(([r, op]) => (
              <View key={r} style={abs({ left: 100 - r, top: 100 - r, width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: 3, borderStyle: 'dashed', borderColor: C.pink, opacity: op })} />
            ))}
          {stage === 1 &&
            [98, 86].map((r) => <View key={r} style={abs({ left: 100 - r, top: 100 - r, width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: 3, borderColor: C.ink, opacity: 0.35 })} />)}
          {stage >= 2 &&
            (
              [
                [100, C.cyan, -4],
                [100, C.magenta, 4],
                [92, '#000', 0],
              ] as const
            ).map(([r, c, dx]) => (
              <View key={c} style={abs({ left: 100 - r + dx * (stage - 1), top: 100 - r, width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: stage === 2 ? 4 : 6, borderColor: c })} />
            ))}
          {stage === 3 && (
            <>
              <View style={abs({ left: 25 + 9, top: 25 - 5, width: 150, height: 150, borderRadius: 75, borderWidth: 4, borderColor: C.cyan })} />
              <View style={abs({ left: 25 - 9, top: 25 + 5, width: 150, height: 150, borderRadius: 75, borderWidth: 4, borderColor: C.magenta })} />
            </>
          )}
          <View style={abs({ left: 25, top: 25, width: 150, height: 150, borderRadius: 75, backgroundColor: avBg, borderWidth: 4, borderColor: '#000', overflow: 'hidden', alignItems: 'center', transform: [{ rotate: `${avRot}deg` }] })}>
            <View style={{ marginTop: 2 }}>
              <ParentAvatar who={alarm.who} mood={mood} size={146} />
            </View>
          </View>
        </Animated.View>

        <StageStickers stage={stage} label={label} wobble={wobble} shake={shake} />
        {stage === 3 && (
          <Animated.View style={abs({ left: 264, top: 182, width: 118, height: 118, zIndex: 24, transform: [{ rotate: '-12deg' }, { scale: burstScale }] as unknown as ViewStyle['transform'] })} pointerEvents="none">
            <Starburst text={'GET\nUP!!!'} size={118} fill={C.lime} fontSize={22} n={16} />
          </Animated.View>
        )}

        {/* name tag: design size for short names; long custom labels grow only to 118 (134 on snooze 3) so they stay clear of the stickers, then truncate */}
        <View style={abs({ left: 0, width: DW, top: acy + 64, zIndex: 22, alignItems: 'center' })} pointerEvents="none">
          <View
            style={[
              { minWidth: stage < 3 ? 110 : 128, maxWidth: stage < 3 ? 118 : 134, transform: [{ rotate: `${[-2, 2, -2, 3][stage]}deg` }] },
              { backgroundColor: '#000', borderWidth: 3, borderColor: '#fff', borderRadius: 12, paddingVertical: 1, paddingHorizontal: stage < 3 ? 8 : 0, alignItems: 'center' },
              hardShadow(3, 3, C.ink),
            ]}
          >
            {/* One line for every name. Snooze 3 short names (≤4 chars) get "NAME (LOVES U ❤️)": padding 1/0 keeps "DAD (LOVES U ❤️)" whole at 12pt,
                and wider 4-char names (MAMA, NANA) shrink to fit instead of wrapping. Long names keep the tail ellipsis. */}
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              adjustsFontSizeToFit
              minimumFontScale={stage === 3 ? 0.7 : 0.8}
              style={{ fontFamily: F.chunk, fontSize: stage < 3 ? 13 : stage === 3 && tag3Full(label) ? tag3Size(label) : 12, color: '#fff' }}
            >
              {stage < 3 ? `${label.toUpperCase()} 🔊` : nameTag3(label)}
            </Text>
          </View>
        </View>

        {/* caption card */}
        <Animated.View
          style={[abs({ left: 20, top: stage === 3 ? 400 : 397, width: 353, height: stage === 3 ? 88 : 96, zIndex: 30 }), { transform: [{ rotate: `${capRot}deg` }, ...shakeT] } as object]}
          testID="ring-caption"
          accessible
          accessibilityLabel={captionLabel(tone, stage, time, count)}
        >
          <View style={[{ flex: 1, borderWidth: 2.5, borderColor: '#000', borderRadius: 20, backgroundColor: capBg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }, hardShadow(5, 5, '#000')]}>
            <Caption stage={stage} tone={tone} time={time} count={count} rm={rm} />
          </View>
        </Animated.View>

        {/* waveform */}
        <View style={abs({ left: 20, top: stage === 3 ? 528 : 530, width: 353, height: 56, zIndex: 25, backgroundColor: stage === 3 ? '#FFE600' : '#fff', borderWidth: 2.5, borderColor: '#000', borderRadius: 14, paddingHorizontal: 10, justifyContent: 'center', overflow: 'hidden' })}>
          <Waveform
            seed={stage}
            amp={[0.75, 0.9, 1, 1][stage]}
            spiky={stage >= 2}
            split={stage >= 2}
            color={stage === 0 ? C.pink : stage === 1 ? C.ink : '#000'}
            active
            reduceMotion={rm}
          />
        </View>

        <View style={abs({ left: 20, top: stage === 3 ? 608 : 610, zIndex: 25 })}>
          <MoodMeter stage={stage} width={353} reduceMotion={rm} />
        </View>

        {stage >= 2 && (
          <View style={abs({ left: 0, top: 0, width: DW, height: DH, zIndex: 40 })} pointerEvents="none">
            <Scanlines />
          </View>
        )}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: btnLeft, top: btnTop, width: btnW, height: btnH, zIndex: 45, opacity: fade }}>
        <Buttons stage={stage} comeback={comeback} onSnooze={snooze} onDismiss={dismiss} style={{ left: 0, top: 0, width: btnW, height: btnH, gap: 12 * s }} />
      </Animated.View>
    </View>
  );
}
