# Get UP – Maestro E2E (iOS simulator, unattended)

App id (from `app.json` → `expo.ios.bundleIdentifier`): **`app.getup.momscold`**.
Validated syntax with Maestro CLI **2.13.0** (`maestro check-syntax` → 0 errors on all 15 flow files).
Pin that version in CI so artifact layout and selectors do not drift.

## Files

```
.maestro/
  config.yaml                 workspace config: only 00_*.yaml is a top-level flow
  00_full_run.yaml            the whole journey, wrapped in startRecording/stopRecording
  README.md
  subflows/
    01_onboarding_avatar.yaml     onboarding screen + avatar picker (Dad/Mom/Grandma/Guardian + custom label)
    02_recording.yaml             mic permission, record Sweet take, playback (silent sim mic tolerated)
    03_preset_sheet.yaml          preset sheet: open, previews, select, Close (X), reopen, "Use this voice"
    04_alarm_create.yaml          setup "New alarm": Cancel path, Save
    05_alarm_edit.yaml            setup "Edit alarm": wake AM→PM, Save; Edit→Cancel
    06_dev_panel_ring.yaml        dev panel: Ring now / Snooze 1 / 2 / 3, each dismiss button
    07_snooze_chain.yaml          Snooze → "Snoozed" card → "DEV: ring again now" ×3, "Actually, I'm up"
    08_voices_delete_new.yaml     Voices, Delete (Cancel + confirm), "+ New alarm" → Skip → Save, relaunch persistence
    _pause.yaml                   fixed pause helper (env MS)
    _system_alerts.yaml           fallback taps for iOS permission alerts + app error alerts (screenshotted)
    _assert_locked_decisions.yaml          no guilt meter/money UI, no live-caption chips, no 'Five more minutes'
    _assert_no_date_pill_or_badge.yaml     screens 3-5 (see mapping below)
    _assert_pill_and_badge_snooze3.yaml    screen 6 keeps badge + date pill
    _assert_comeback.yaml                  snooze 1-3 dismiss button + comeback line
```

## How the workflow should run it

Prerequisites on the macOS runner: Xcode + a booted iOS simulator, Java 17 (`actions/setup-java`), Maestro CLI,
and the app **installed on that simulator** (`xcrun simctl install booted <path>/GetUP.app`). The flow itself
runs `launchApp` with `clearState: true`, so every run starts from a fresh install state.

```bash
curl -Ls "https://get.maestro.mobile.dev" | MAESTRO_VERSION=2.13.0 bash
export PATH="$HOME/.maestro/bin:$PATH"

maestro check-syntax .maestro/00_full_run.yaml .maestro/subflows/*.yaml   # optional fast pre-check

maestro test .maestro/00_full_run.yaml \
  --format junit --output report.xml \
  --test-output-dir artifacts \
  --debug-output artifacts/debug
```

Optional: `-e REQUIRE_RECORDING=1` makes "the Sweet take was actually saved" a hard failure (default `0`: a silent or
absent simulator mic, or a recorder error alert, is screenshotted and tolerated).

Expected run time: roughly 6–12 min (the ringing screens animate constantly, so Maestro's settle wait is capped
with `waitToSettleTimeoutMs: 500` on taps there). Give the job `timeout-minutes: 30`.

### Build requirement: the dev panel only exists when `__DEV__` is true

`src/app/home.tsx` renders `DevTools` (Ring now, Snooze 1/2/3, Notify, Reset) only under `__DEV__`, and
`src/app/ring.tsx` shows "DEV: ring again now" only under `__DEV__`. A **Release** simulator build has neither,
and `06_dev_panel_ring.yaml` / `07_snooze_chain.yaml` will fail at their first step (intended: no silent skip).
Two ways to satisfy it, Builder's choice:

1. **Debug build + Metro** (no source change): `npx expo run:ios --configuration Debug` then keep
   `npx expo start` running on port 8081 for the whole Maestro run. Watch for LogBox warning toasts/dev overlays
   covering the bottom buttons (set `LogBox.ignoreAllLogs` or fix the warnings if flows flake).
2. **Release build with an E2E switch** (needs a small app change): e.g. `const SHOW_DEV = __DEV__ || process.env.EXPO_PUBLIC_E2E === '1'`
   in `home.tsx` and `ring.tsx`, build with `EXPO_PUBLIC_E2E=1`. No Metro, no dev overlays: more stable.

## Where artifacts land and what to upload

`--test-output-dir artifacts` makes Maestro 2.x write one bundle per session/flow:

```
artifacts/<yyyy-MM-dd_HHmmss>/00_full_run-or-flow-name/
  takeScreenshot/…png        42 ordered screenshots, names start with the 2-digit step number (01_…, 02_…)
  startRecording/full_run.mp4   whole-run video
  commands.json, manifest.json, logs/
artifacts/debug/maestro.log     (from --debug-output)
report.xml                      JUnit (not inside artifacts/: written to the path given to --output)
```

The exact sub-folder names depend on the Maestro version, so do not hard-code them. Upload:

| What | Path |
|---|---|
| Everything (screenshots, video, logs, commands.json) | `artifacts/**` |
| JUnit report | `report.xml` |
| Session log (default location, in case `--debug-output` is dropped) | `~/.maestro/tests/**` |

To list them: `find artifacts \( -name '*.png' -o -name '*.mp4' \) | sort`.
Upload with `if: always()` so failed runs still publish the video and the failure screenshots.

## Screenshot index (ordered)

| # | Name | Screen |
|---|---|---|
| 01 | onboarding_initial | Onboarding (design 01) |
| 02–05 | avatar_mom_selected, avatar_grandma_selected, avatar_guardian_custom_label, avatar_dad_reselected | Avatar picker |
| 06–08 | recording_in_progress, recording_saved (or recording_NOT_saved_simulator_mic_fallback), take_playback | Recording |
| 09–14 | preset_sheet_open, preset_preview_playing_june/cal, preset_cal_selected, preset_sheet_closed_no_change, onboarding_after_use_this_voice | Preset sheet (design 08) |
| 15–18 | setup_new_alarm, setup_escalation_list, setup_cancelled_back_on_onboarding, home_after_save | Alarm setup (design 02) + home |
| 19–21 | setup_edit_before, setup_edit_wake_pm, home_after_edit | Edit |
| 22 | home_dev_panel | Dev panel |
| 23, 25, 27, 29 | ring_now_stage0, snooze1_ringing, snooze2_ringing, snooze3_ringing | Ringing screens (design 03–06) |
| 24, 26, 28, 30 | home_after_im_up, …_after_snooze1/2/3_dismiss | After each dismiss button |
| 31–35 | snoozed_card_after_ring/snooze1/2/3, home_after_actually_im_up | Snoozed card chain |
| 36–42 | voices_onboarding…, delete_confirm_alert, home_empty_after_delete, new_alarm_onboarding, setup_after_skip, home_new_alarm_saved, home_after_relaunch_persisted | Voices, delete, new alarm, persistence |

Unnumbered extras appear only if something unexpected pops up: `system_alert_permission`, `app_alert_not_scheduled`,
`app_alert_recording_problem` (each is a real finding worth reading).

## Locked decisions: what is asserted and how

| Decision | Assertion | Where |
|---|---|---|
| No guilt meter / money UI | `assertNotVisible` regex: guilt, accrued, display only, settles, `$<digit>`, `of $`, `cap $` (the v2 meter strings) | `_assert_locked_decisions.yaml`, run on every main screen |
| No live-caption chips | `assertNotVisible` `.*live captions?.*` (v3 chip text "LIVE CAPTIONS · SWEET TONE"). Caption **cards** stay and are asserted visible on every ring stage | same |
| No "Five more minutes" | `assertNotVisible` `.*five more minutes.*` on every screen, and again on the snooze 1-3 dismiss buttons. (Snooze 1 caption "Five minutes already…" is allowed and asserted.) | same + `_assert_comeback.yaml` |
| "I'm Up" on the ringing screen | `assertVisible "I'm Up.*"` after Ring now; also `assertNotVisible "I'm Up.*"` on snooze 1 (stage ≥1 uses the comeback + label "Stop alarm") | `06_dev_panel_ring.yaml` |
| No date pill / badge on screens 3-5 | see mapping below | `_assert_no_date_pill_or_badge.yaml` |
| Snooze 1-3 random comebacks | assert the dismiss button exists ("Stop alarm", hard) and a comeback line from the 15-line list is visible (soft/optional, see caveat). **Randomness itself (never the same twice in a row, uniform draw from the 15) cannot be proven in one run; it is covered by code review of `pickComeback()` / `enter()` in `src/lib/comebacks.ts` and `src/app/ring.tsx`.** | `_assert_comeback.yaml` |

### "Screens 3-5" mapping

The numbers are the design v5 PNG numbers (`mom-scold-design/v5/NOTES.md`, the design set kept outside this repo), not app routes:

| Design screen | App | Date pill + status badge |
|---|---|---|
| 01-onboarding-record | `onboarding.tsx` | n/a |
| 02-alarm-setup | `setup.tsx` | n/a |
| **03-ringing** | `ring.tsx`, stage 0 (Ring now) | **none** (asserted absent) |
| **04-snooze-1** | `ring.tsx`, stage 1 | **none** (asserted absent) |
| **05-snooze-2** | `ring.tsx`, stage 2 | **none** (asserted absent) |
| 06-snooze-3 | `ring.tsx`, stage 3 | **kept**: "SNOOZE 3 / 3" badge and "Sat · Dec 5" date pill (asserted present) |
| 08-preset-voice-sheet | `PresetSheet.tsx` | n/a |

Date pill regex: `(Mon|Tue|Wed|Thu|Fri|Sat|Sun) . [A-Z][a-z]{2} [0-9]{1,2}` (produced by `dateChip()`); badge regex `SNOOZE n / 3` and `⏰ RINGING`.

## iOS accessibility-tree caveats (why some selectors look odd)

Maestro on iOS reads the accessibility tree. A `Pressable` that sets `accessibilityLabel` makes its children invisible to Maestro.

* **Dismiss button on snooze 1-3**: label is "Stop alarm". Only E2E builds (`EXPO_PUBLIC_E2E=1`, as CI builds them) expose the comeback as the button's `accessibilityValue`; dev and store builds don't, so VoiceOver never reads the joke line (design NOTES). The hard assertion is the button; the comeback assertion stays `optional` and screenshots show the line. The visible comeback `Text` has `testID="ring-comeback"` (reachable on web; on iOS it sits inside the accessible button, so use the value).
* **Preset rows**: `PresetRow` is an accessible Pressable with a nested preview button, so the preview button is tapped by point (`point: "91%,50%"`) inside the row; the "SELECTED"/"Previewing" chips are checked through the `selected` state and screenshots.
* **"Use this voice"**: its `accessibilityLabel` is `Use <Name>’s voice`, so the flow taps `Use .* voice`.
* **Delete confirm**: the system alert's "Delete" and the card's "Delete" button share a label; the flow taps `Delete`, then `Delete` with `index: 1` if the alert is still up.
* **Wheel edit**: the wake AM/PM wheel has two values, so one upward swipe deterministically lands on PM (hour/minute wheels are not driven: swipe distance is not deterministic).

## testIDs / selectors for Builder (optional, nothing was added to app source)

The flows use label/text selectors only. These would make them sturdier (iOS `testID` → `accessibilityIdentifier`, Maestro `id:`).
Items 1-2 matter most because label selectors cannot reach those elements today.

| # | Component (file) | Suggested `testID` | Why |
|---|---|---|---|
| 1 | Dismiss `Pressable` in `Buttons` (`src/app/ring.tsx`) | `ring-dismiss`, **and expose the comeback**: e.g. `accessibilityValue={{ text: comeback }}` or put it in the label (`accessibilityLabel={stage === 0 ? "I'm Up" : `${comeback}. Stop alarm`}`) | Today the comeback Text is hidden inside an accessible parent whose label is "Stop alarm", so Maestro cannot read it. This turns the soft comeback assertion in `_assert_comeback.yaml` into a hard one. (`comebacks.ts` says the label should stay "Stop alarm": the value route keeps that.) |
| 2 | `PresetRow` (`src/components/PresetSheet.tsx`): row Pressable + nested preview Pressable | `preset-row-<id>`, `preset-preview-<id>` and restructure so the preview button is a **sibling** of the select Pressable (or set the row `accessible={false}` and give the select area its own Pressable) | A nested button inside an accessible Pressable is not in the iOS accessibility tree (also an a11y problem for VoiceOver), so the flow taps by point. |
| 3 | Snooze `Pressable` in `Buttons` (`ring.tsx`) | `ring-snooze` | Exact label "Snooze" is shared with nothing else today, but stable. |
| 4 | `DevTools` buttons (`src/app/home.tsx`) | `dev-ring-now`, `dev-snooze-1`, `dev-snooze-2`, `dev-snooze-3`, `dev-reset` | Avoid label drift. |
| 5 | `Snoozed` card (`ring.tsx`): dismiss + dev button | `snoozed-dismiss`, `snoozed-ring-again` | |
| 6 | `NeoButton` usages (`Neo.tsx` already spreads `testID` to the Pressable): "Set the alarm →", "Use this voice", "+ New alarm", Edit / Voices / Delete in `AlarmCard` | `onboarding-next`, `preset-use-voice`, `home-new-alarm`, `home-edit-<alarmId>`, `home-voices-<alarmId>`, `home-delete-<alarmId>` | Delete: the card button and the system alert share the label "Delete". |
| 7 | Setup nav (`src/app/setup.tsx`) | `setup-cancel`, `setup-save` | |
| 8 | `WheelColumn` (`src/components/TimeWheel.tsx`) | `wheel-bedtime-hour`, `wheel-bedtime-minute`, `wheel-bedtime-ampm`, `wheel-wake-…` (same three) | Labels exist ("Wake up AM or PM"), IDs are sturdier for swipes. |
| 9 | `AvatarChip` (`onboarding.tsx`) | `avatar-dad`, `avatar-mom`, `avatar-grandma`, `avatar-guardian` | |
| 10 | `ToneRecorderRow` buttons | `tone-<sweet/firm/angry>-record`, `-stop`, `-play`, `-rerecord` | |
| 11 | Snooze 3 badge + date pill `View`s (`ring.tsx` stage 3) and caption card | `ring-status-badge`, `ring-date-pill`, `ring-caption` | Lets the "no pill/badge on screens 3-5" check be `assertNotVisible: { id: ... }` instead of a regex. |

## Not covered

* Reorder (drag) of the escalation list (long-press drag; only rendering + labels are asserted).
* Hour/minute wheel values (only AM/PM is driven).
* Audible output, real microphone input, haptics, notification banner delivery (`Notify in 10 s`), and the 5-minute real snooze timer (skipped with the dev "ring again now").
* Reduce Motion variants, VoiceOver.
* Dev panel "Reset" (never tapped, it wipes state; `clearState` is used instead).
* Share button on onboarding ("Coming soon" alert).
