import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { presetById } from './presets';
import type { Alarm, Take, Tone } from './types';


const isWeb = Platform.OS === 'web';

function alarmDir(alarmId: string) {
  return new Directory(Paths.document, 'takes', alarmId);
}

/** Resolve a stored take to a playable URI. */
export function takeUri(take: Take): string {
  if (isWeb || take.file.startsWith('blob:') || take.file.includes('://')) return take.file;
  return new File(Paths.document, take.file).uri;
}

/**
 * Move a fresh recording out of the recorder's temp location into
 * <documents>/takes/<alarmId>/<tone>-<timestamp>.m4a and delete the previous take.
 * Returns the path relative to the document directory.
 */
export async function persistRecording(tempUri: string, alarmId: string, tone: Tone, previous?: Take): Promise<string> {
  if (isWeb) return tempUri; // web preview only: blob URL lives for this session
  const dir = alarmDir(alarmId);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const src = new File(tempUri);
  const ext = src.extension || '.m4a';
  const name = `${tone}-${Date.now()}${ext}`;
  const dest = new File(dir, name);
  await src.move(dest);
  if (previous) deleteTake(previous);
  return `takes/${alarmId}/${name}`;
}

export function deleteTake(take: Take) {
  if (isWeb) return;
  try {
    const f = new File(Paths.document, take.file);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

export function deleteAlarmFiles(alarmId: string) {
  if (isWeb) return;
  try {
    const dir = alarmDir(alarmId);
    if (dir.exists) dir.delete();
  } catch {
    // ignore
  }
}

/** Snooze count picks the slot: ring + snooze 1 → slot 0, snooze 2 → slot 1, snooze 3+ → slot 2. */
export function toneForStage(alarm: Alarm, stage: number): Tone {
  const slot = stage <= 1 ? 0 : stage === 2 ? 1 : 2;
  return alarm.escalation[slot] ?? 'sweet';
}

/** Audio source for a tone: the recorded take if present, otherwise the chosen preset's take. */
export function sourceForTone(alarm: Alarm, tone: Tone): number | { uri: string } {
  const take = alarm.takes[tone];
  if (take) return { uri: takeUri(take) };
  return presetById(alarm.presetId).takes[tone];
}
