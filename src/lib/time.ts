import type { HM } from './types';

export const pad2 = (n: number) => String(n).padStart(2, '0');

export function to12(hm: HM) {
  const ampm = hm.h >= 12 ? 'PM' : 'AM';
  const h = hm.h % 12 === 0 ? 12 : hm.h % 12;
  return { h, m: hm.m, ampm } as const;
}

export function from12(h12: number, m: number, ampm: 'AM' | 'PM'): HM {
  const h = (h12 % 12) + (ampm === 'PM' ? 12 : 0);
  return { h, m };
}

/** "6:30" style (no AM/PM), as on the ringing screens. */
export function clockText(hm: HM) {
  const t = to12(hm);
  return `${t.h}:${pad2(t.m)}`;
}

export function addMinutes(hm: HM, mins: number): HM {
  const total = (((hm.h * 60 + hm.m + mins) % 1440) + 1440) % 1440;
  return { h: Math.floor(total / 60), m: total % 60 };
}

/** Minutes from bedtime to wake time, wrapping past midnight. */
export function sleepMinutes(bed: HM, wake: HM) {
  const b = bed.h * 60 + bed.m;
  const w = wake.h * 60 + wake.m;
  return (w - b + 1440) % 1440;
}

export function formatDuration(mins: number) {
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

/** "Sat · Dec 5" */
export function dateChip(d = new Date()) {
  const wd = d.toLocaleDateString('en-US', { weekday: 'short' });
  const md = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${wd} · ${md}`;
}

export const SNOOZE_MINUTES = 5;
