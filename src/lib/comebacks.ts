/**
 * Kid-style comebacks for the lime dismiss button on snooze 1–3 (NOTES.md list of 15).
 * "Five more minutes" is replaced by "Alright, alright" because it reads like another snooze.
 * The button always stops the alarm; its accessibilityLabel stays "Stop alarm".
 */
export const COMEBACKS = [
  'Stop it',
  'Stop the lecture',
  'Alright, alright',
  'Okay okay, I get it',
  'I heard you',
  "I'm UP, jeez",
  "Fine, I'm getting up",
  "Chill, I'm awake",
  'Not the lecture again',
  'You win',
  'Enough!!',
  "I'm literally up",
  'Ugh, fine',
  'Can you not',
  'Okaaay, stop',
] as const;

export type Comeback = (typeof COMEBACKS)[number];

/** Hand-tuned two-line wraps from the design (variants board), so nothing ever truncates. */
export const COMEBACK_WRAP: Partial<Record<Comeback, string>> = {
  'Stop the lecture': 'Stop the\nlecture',
  'Okay okay, I get it': 'Okay okay,\nI get it',
  "Fine, I'm getting up": "Fine, I'm\ngetting up",
  "Chill, I'm awake": "Chill, I'm\nawake",
  'Not the lecture again': 'Not the lecture\nagain',
  "I'm literally up": "I'm literally\nup",
};

/** Pick a random comeback that is never the same as `previous`. */
export function pickComeback(previous: string | null | undefined, rand: () => number = Math.random): Comeback {
  const pool = COMEBACKS.filter((c) => c !== previous);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}
