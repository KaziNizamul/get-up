import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioSource } from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';

/** Elapsed seconds as m:ss ("0:02", "1:05"). */
export function formatClock(seconds: number) {
  const t = Math.max(0, Math.floor(seconds));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

/** One shared preview player: only one clip at a time; starting another stops the current one. */
export function usePreview() {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [key, setKey] = useState<string | null>(null);
  const playingKey = status.playing ? key : null;

  // Fallback clock: if the player never reports a currentTime (seen on some web builds), count wall-clock time
  // from when playback started so the row still shows a live m:ss.
  const [startedAt, setStartedAt] = useState(0);
  const [wall, setWall] = useState(0);
  useEffect(() => {
    if (!status.playing || !startedAt) return;
    const id = setInterval(() => setWall((Date.now() - startedAt) / 1000), 250);
    return () => clearInterval(id);
  }, [status.playing, startedAt]);
  let currentTime = status.currentTime > 0 ? status.currentTime : wall;
  if (status.duration > 0) currentTime = Math.min(currentTime, status.duration);
  if (!status.playing) currentTime = 0;

  const toggle = useCallback(
    async (k: string, source: AudioSource) => {
      if (playingKey === k) {
        player.pause();
        setKey(null);
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
      setKey(k);
      setStartedAt(Date.now());
      setWall(0);
      player.replace(source);
      player.seekTo(0).catch(() => {});
      player.play();
    },
    [playingKey, player],
  );

  const stop = useCallback(() => {
    player.pause();
    setKey(null);
  }, [player]);

  return { playingKey, currentTime, toggle, stop };
}
