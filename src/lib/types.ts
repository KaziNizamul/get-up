/** Onboarding picker shows the first four; grandpa and sprout are preset-only characters. */
export type Who = 'dad' | 'mom' | 'grandma' | 'guardian' | 'grandpa' | 'sprout';
export type PickerWho = 'dad' | 'mom' | 'grandma' | 'guardian';
export type PresetId = 'june' | 'cal' | 'bea' | 'sam' | 'art' | 'sprout';
export type Tone = 'sweet' | 'firm' | 'angry';
export type Mood = 'sweet' | 'gentle' | 'firm' | 'angry';
/** 0 = ringing, 1..3 = snooze count (3 also covers 3+). */
export type Stage = 0 | 1 | 2 | 3;

/** 24h clock time. */
export type HM = { h: number; m: number };

export type Take = {
  /** Path relative to the app document directory (stable across container moves), or a blob: URI on web. */
  file: string;
  durationMs: number;
  /** 0..1 levels sampled from recorder metering, for the mini waveform. */
  levels: number[];
  recordedAt: number;
};

export type Alarm = {
  id: string;
  who: Who;
  /** Displayed name, e.g. "Dad" or a custom guardian label. */
  label: string;
  bedtime: HM;
  wake: HM;
  /** Order of takes: index 0 rings + snooze 1, index 1 snooze 2, index 2 snooze 3+. */
  escalation: Tone[];
  takes: Partial<Record<Tone, Take>>;
  /** Preset voice that fills any slot without a recorded take (default June). */
  presetId: PresetId;
  /** True once the user picked a preset in the sheet: unrecorded slots then show as filled by it. */
  presetChosen: boolean;
  enabled: boolean;
  /** Set once the user has saved it from the setup screen (drafts from onboarding are false). */
  configured: boolean;
  notificationIds: string[];
  createdAt: number;
};

export const WHO_LABEL: Record<Who, string> = {
  dad: 'Dad',
  mom: 'Mom',
  grandma: 'Grandma',
  guardian: 'Guardian',
  grandpa: 'Grandpa',
  sprout: 'Sprout',
};

export const PICKER_WHO: PickerWho[] = ['dad', 'mom', 'grandma', 'guardian'];

export const TONES: Tone[] = ['sweet', 'firm', 'angry'];
