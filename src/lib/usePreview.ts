import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioSource } from 'expo-audio';
import { useCallback, useState } from 'react';

/** One shared preview player: only one clip at a time; starting another stops the current one. */
export function usePreview() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [key, setKey] = useState<string | null>(null);
  const playingKey = status.playing ? key : null;

  const toggle = useCallback(
    async (k: string, source: AudioSource) => {
      if (playingKey === k) {
        player.pause();
        setKey(null);
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
      setKey(k);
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

  return { playingKey, currentTime: status.currentTime, toggle, stop };
}
