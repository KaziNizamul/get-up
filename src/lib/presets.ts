import type { PresetId, Tone, Who } from './types';

export type PresetVoice = {
  id: PresetId;
  name: string;
  role: string;
  vibe: string;
  who: Who;
  /** Face shown in the sheet row. */
  mood: 'sweet' | 'gentle' | 'firm' | 'angry';
  takes: Record<Tone, number>;
};

/**
 * Six bundled stand-in voices (design v5, 08-preset-voice-sheet). Audio is PLACEHOLDER robot TTS
 * (espeak-ng, generated on the box) until real voice files exist. No real people or soundalikes.
 */
export const PRESETS: PresetVoice[] = [
  {
    id: 'june',
    name: 'June',
    role: 'Classic mom',
    vibe: 'Asks nicely. Once.',
    who: 'mom',
    mood: 'sweet',
    takes: {
      sweet: require('../../assets/presets/june-sweet.m4a'),
      firm: require('../../assets/presets/june-firm.m4a'),
      angry: require('../../assets/presets/june-angry.m4a'),
    },
  },
  {
    id: 'cal',
    name: 'Cal',
    role: 'Classic dad',
    vibe: "Coffee's been ready. So has he.",
    who: 'dad',
    mood: 'gentle',
    takes: {
      sweet: require('../../assets/presets/cal-sweet.m4a'),
      firm: require('../../assets/presets/cal-firm.m4a'),
      angry: require('../../assets/presets/cal-angry.m4a'),
    },
  },
  {
    id: 'bea',
    name: 'Bea',
    role: 'Grandma',
    vibe: 'Soft voice. Zero deals.',
    who: 'grandma',
    mood: 'sweet',
    takes: {
      sweet: require('../../assets/presets/bea-sweet.m4a'),
      firm: require('../../assets/presets/bea-firm.m4a'),
      angry: require('../../assets/presets/bea-angry.m4a'),
    },
  },
  {
    id: 'sam',
    name: 'Sam',
    role: 'Guardian',
    vibe: 'The responsible one. No excuses.',
    who: 'guardian',
    mood: 'firm',
    takes: {
      sweet: require('../../assets/presets/sam-sweet.m4a'),
      firm: require('../../assets/presets/sam-firm.m4a'),
      angry: require('../../assets/presets/sam-angry.m4a'),
    },
  },
  {
    id: 'art',
    name: 'Art',
    role: 'Grandpa',
    vibe: 'Up since 5. Not mad, just tired.',
    who: 'grandpa',
    mood: 'firm',
    takes: {
      sweet: require('../../assets/presets/art-sweet.m4a'),
      firm: require('../../assets/presets/art-firm.m4a'),
      angry: require('../../assets/presets/art-angry.m4a'),
    },
  },
  {
    id: 'sprout',
    name: 'Sprout',
    role: 'Sgt. fern',
    vibe: 'Hydrated, photosynthetic, disappointed.',
    who: 'sprout',
    mood: 'angry',
    takes: {
      sweet: require('../../assets/presets/sprout-sweet.m4a'),
      firm: require('../../assets/presets/sprout-firm.m4a'),
      angry: require('../../assets/presets/sprout-angry.m4a'),
    },
  },
];

export const presetById = (id: PresetId) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];
