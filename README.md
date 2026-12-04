# Get UP (Mom Scold) — Expo app

A parent or guardian is your alarm. Record three takes (sweet, firm, angry) or pick a stand-in preset voice; every snooze escalates the voice **and** the screen, up to the snooze-3 meltdown.

- **Design source:** `/workspace/mom-scold-design/v5/` (PNGs 01–08 + NOTES.md). v5 replaced v4: no status badge / date pill on ringing, snooze 1, snooze 2 (snooze 3 keeps both), plus the preset-voice sheet (08).
- **Stack:** Expo SDK 58 (React Native 0.88, React 19.3), Expo Router, expo-audio, expo-file-system, expo-notifications, AsyncStorage, react-native-svg, expo-linear-gradient, react-native-gesture-handler v3. Managed workflow / CNG: there are no committed `ios/` or `android/` folders; native settings live in `app.json` config plugins.
- **Package manager:** pnpm only (`pnpm exec`, `pnpm dlx`; never npm/npx). Default isolated `node-linker` (not hoisted).

## Why SDK 58
Expo Go from the App Store (58.0.5, Oct 22 2026) runs **SDK 58 only**; SDK 57 projects no longer open in the store build. Because the only test device is an iPhone with no Mac, Expo Go is the free preview path, so the project must be on SDK 58.

## Preview on an iPhone (free, no Mac, no paid builds)
1. Install **Expo Go** from the App Store on the iPhone.
2. On the box: `cd /workspace/get-up && pnpm exec expo start --tunnel ngrok`
   - `--tunnel` alone now uses Expo's signed tunnel, which requires `expo login` (a free Expo account). `--tunnel ngrok` works anonymously via the bundled `@expo/ngrok` dev dependency.
3. Open the printed `exp://…exp.direct` URL on the iPhone (scan the QR with the Camera app, or paste the URL into Expo Go → "Enter URL manually").
4. In the app: record or pick a preset → **Set the alarm** → **Save**. On the home screen, the dashed **DEV ONLY** panel has *Ring now / Snooze 1 / 2 / 3* and *Notify in 10 s* to test the whole ringing flow without waiting for the alarm.

Web preview (layout only, no recording persistence/notifications): `pnpm web`.

## Scripts
| Script | What |
|---|---|
| `pnpm start` / `pnpm tunnel` | Metro dev server (LAN) / tunnel (`--tunnel`, needs `expo login`; use `pnpm exec expo start --tunnel ngrok` without an account) |
| `pnpm lint` | `expo lint` (eslint-config-expo, React Compiler rules) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm doctor` | `expo-doctor` (run as `pnpm dlx expo-doctor@latest`) |
| `pnpm export:ios` | `expo export --platform ios` (JS bundle sanity check; not an IPA) |
| `pnpm check:comebacks` | 15 comebacks, "Five more minutes" replaced by "Alright, alright", never the same twice in a row (100k picks) |

## What's wired vs stubbed
**Wired (real):**
- Avatar picker (Dad / Mom / Grandma / Guardian with a custom label field for Guardian).
- Recording with `expo-audio` (`useAudioRecorder`, HIGH_QUALITY m4a, metering → mini waveform, 8 s cap via `record({ forDuration: 8 })`), stop, playback, re-record. Files are moved to `<Documents>/takes/<alarmId>/<tone>-<ts>.m4a` with `expo-file-system` (`File`/`Directory`/`Paths`); the old take is deleted. Paths are stored **relative** to Documents so they survive container moves.
- Per-alarm persistence in AsyncStorage (`getup:state:v1`): who/label, bedtime, wake, escalation order, takes, preset, enabled.
- Preset sheet (08): six stand-ins (June, Cal, Bea, Sam, Art, Sprout) with one-at-a-time preview, Selected vs Previewing states, close/backdrop dismiss without changes, "Use this voice" fills all three slots (drops recorded takes). Onboarding preset row shows the chosen preset (default **June**).
- Alarm setup: custom snapping time wheels (5-min steps; VoiceOver adjustable), sleep-length sticker, escalation list with hold-&-drag on ≡ (gesture-handler v3 pan) plus VoiceOver "Move up / Move down" actions.
- Ringing → snooze 1 → 2 → 3: snooze count picks the take (ring + snooze 1 → slot 1, snooze 2 → slot 2, snooze 3+ → slot 3 of the escalation list), looping playback at rising volume, haptics, all v5 visuals (glitch text, stickers, starbursts, hazard tape, scanlines, RGB-split waveform, mood meter). Snooze 3 caption: `IT'S 6:45. THREE SNOOZES?? YOU'RE COOKED. GET. UP. NOW!` (time = wake + 15 min, so exactly 6:45 for the default 6:30 alarm).
- Dismiss on snooze 1–3: random kid comeback each time, never twice in a row (persisted across launches), sub-label "stops the alarm", `accessibilityLabel="Stop alarm"`. Ringing keeps "I'm Up ☀️".
- Reduce Motion (`AccessibilityInfo` + listener): static glitch offsets, no shake/wobble/pulse/marquee, waveform static with gentle fade, mood marker jumps, cross-fade only. Bursts ≤ 1 per 1.2 s (WCAG 2.3.1).

**Stubbed:**
- **Alarm scheduling** = a daily local notification at wake time (`expo-notifications`, `timeSensitive`) and a one-shot notification per snooze. Tapping it opens the ringing flow. In-app, a snooze countdown re-rings and cancels the backup notification.
- **Preset audio** = placeholder robot TTS (espeak-ng) in `assets/presets/*.m4a`, one file per voice × tone. Replace with real recordings later (same filenames).
- **Invite link** row = UI only (Share shows a "coming soon" alert).

## Real alarms later: AlarmKit + a development build
A local notification is not an alarm: it plays ≤ 30 s of sound, honours the mute switch / Focus / Do Not Disturb, can't take over the lock screen, and the app's custom audio won't play unless the user opens it.

What a real alarm needs:
1. **AlarmKit** (iOS 26+): `AlarmManager` schedules system alarms that break through Silent/Focus, show a full-screen alert + Live Activity, and support snooze/stop intents. Requires `NSAlarmKitUsageDescription` in Info.plist and the user's authorization (`AlarmManager.requestAuthorization`). Custom sounds must be bundled in the app (or Library/Sounds) — so recorded takes would be copied into `Library/Sounds/` and referenced by name; per-snooze escalation maps to rescheduled alarms with a different sound.
2. A **native module** for AlarmKit (a small Expo Module in Swift, or a community package if one exists by then) + a **config plugin** for the Info.plist key / entitlements. Not available in Expo Go.
3. Therefore a **development build** (custom dev client) instead of Expo Go. Building one for a physical iPhone requires:
   - an **Apple Developer Program** membership ($99/yr) for device signing, and
   - a macOS build machine: either a Mac (none available) or **EAS Build** in the cloud. EAS's Free plan is $0 (15 iOS builds/month, low-priority queue) but it is still a third-party build service and needs an Expo account; paid EAS plans are not required. Install via EAS internal distribution (register the iPhone UDID) or TestFlight.
4. Optionally a **Notification Service / App Intent** for Stop/Snooze from the lock screen.

None of that has been done: no EAS builds, no submissions, no store/TestFlight uploads.

## Project layout
```
src/app/            Expo Router screens: index, onboarding (01 + 08 sheet), setup (02), home (+ dev tools), ring (03–06)
src/components/     ParentAvatar, CursedClock, GlitchText, Sticker, Starburst, Backgrounds, HazardTape,
                    Waveform, MoodMeter, TimeWheel, EscalationList, ToneRecorderRow, PresetSheet, Neo (cards/buttons)
src/lib/            store (AsyncStorage), takes (files), presets, notifications (stub), comebacks, copy, time, theme
assets/presets/     placeholder preset takes (18 × m4a)
```
