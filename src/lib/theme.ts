/** Palette, type and tokens from mom-scold-design/v4/NOTES.md. */
export const C = {
  ink: '#17102B',
  inkSoft: '#3d3358',
  cream: '#FFF4E6',
  paper: '#FFFFFF',
  black: '#000000',
  pink: '#FF2E88',
  pinkText: '#D61F72',
  lime: '#C8FF2E',
  cyan: '#00F0FF',
  magenta: '#FF00D4',
  hazard: '#FFE600',
  turmeric: '#FFC21A',
  wheelBand: '#F1E7DA',
  recLive: '#FFE3EE',
  emptyRow: '#FFFBF5',
} as const;

export const F = {
  /** Archivo Black: titles, captions */
  chunk: 'ArchivoBlack_400Regular',
  /** Anton: clock time, snooze-3 caption */
  disp: 'Anton_400Regular',
  /** Permanent Marker: stickers */
  marker: 'PermanentMarker_400Regular',
} as const;

/** Neo-brutalist hard shadow (iOS). Android/web fall back gracefully. */
export const hardShadow = (x = 4, y = 4, color: string = C.ink) => ({
  shadowColor: color,
  shadowOffset: { width: x, height: y },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 0,
  boxShadow: `${x}px ${y}px 0px ${color}`,
});

export const TONE_BG = { sweet: '#FFC2D9', firm: '#FFB020', angry: '#FF8A5C' } as const;
