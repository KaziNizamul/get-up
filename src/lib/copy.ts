import type { Stage, Tone } from './types';

/** Recording scripts / setup rows (NOTES.md "Copy"). */
export const TONE_SCRIPT: Record<Tone, string> = {
  sweet: 'Hey sweetie, time to get up.',
  firm: "I said get UP. I'm counting…",
  angry: 'Put. The phone. Down.',
};

export const TONE_SHORT: Record<Tone, string> = {
  sweet: '“Hey sweetie…”',
  firm: '“I said get UP.”',
  angry: '“Put. The phone. Down.”',
};

export const TONE_NAME: Record<Tone, string> = { sweet: 'Sweet', firm: 'Firm', angry: 'Angry' };

/** Which slot of the escalation list a given position covers. */
export const SLOT_LABEL = ['Rings + snooze 1', 'Snooze 2', 'Snooze 3+'] as const;

export const SNOOZE_SUB: Record<Stage, string> = {
  0: 'still being nice',
  1: "they've noticed",
  2: "they're counting",
  3: 'brave. or silly.',
};

/** "THREE" for snooze 3, then "FOUR", "FIVE"… for later snoozes (the angry screen repeats). */
export const snoozeWord = (n: number) => ['THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'][n - 3] ?? String(n);

/** Snooze 3 caption. With the default 6:30 alarm this reads exactly
 * "IT'S 6:45. THREE SNOOZES?? YOU'RE COOKED. GET. UP. NOW!". Past the third snooze it keeps counting. */
export const angryCaption = (time: string, count = 3) => `IT'S ${time}. ${snoozeWord(count)} SNOOZES?? YOU'RE COOKED. GET. UP. NOW!`;
