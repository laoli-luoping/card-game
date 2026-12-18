// Nine Lanterns — shared game configuration.
// Suits are told apart by colour AND shape: each suit has its own colour,
// its own SVG glyph, and its own name, so a card reads at thumbnail size.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', color: '#ff6b4a', dark: '#c73e22', glyph: 'flame' },
  tide: { id: 'tide', name: 'Tide', color: '#2ec4d8', dark: '#17879a', glyph: 'wave' },
  grove: { id: 'grove', name: 'Grove', color: '#58c472', dark: '#2f8f4c', glyph: 'leaf' },
  gold: { id: 'gold', name: 'Gold', color: '#f5b93f', dark: '#c98a14', glyph: 'sun' },
};

export const SUIT_IDS = Object.keys(SUITS);

// Special cards bend the sum instead of adding a fixed number.
export const SPECIALS = {
  gust: {
    id: 'gust', name: 'Gust', color: '#9b7ede', dark: '#6d4fc2', glyph: 'swirl',
    blurb: 'Take your last card back.',
  },
  mirror: {
    id: 'mirror', name: 'Mirror', color: '#7fb2e5', dark: '#4a7fb8', glyph: 'diamond',
    blurb: 'Copies the rival’s last card.',
  },
  surge: {
    id: 'surge', name: 'Surge', color: '#e563b8', dark: '#b83a8c', glyph: 'bolt',
    blurb: 'Doubles your last value.',
  },
};

export const SPECIAL_IDS = Object.keys(SPECIALS);

export const RULES = {
  handSize: 5,
  targetMin: 13,
  targetMax: 24,
  maxPlaysPerLantern: 14,
  matchPoints: 40,
  lanternsPerMatch: 9,
  radiantBonus: 5,
  pairBonus: 2,
  pairBonusCap: 6,
  festivalBonus: 6,
  festivalStreak: 3,
  tiePoints: 3,
  turnSeconds: 30,
};

export function lanternBasePoints(target) {
  if (target <= 16) return 8;
  if (target <= 20) return 10;
  return 12;
}

export const DIFFICULTIES = {
  easy: { id: 'easy', label: 'Easy', rival: 'Pip', aiDelayMs: 650, blurb: 'A cheerful beginner who sometimes overshoots.' },
  normal: { id: 'normal', label: 'Normal', rival: 'Mara', aiDelayMs: 850, blurb: 'Plays for exact hits and suit combos.' },
  hard: { id: 'hard', label: 'Hard', rival: 'Master Lumen', aiDelayMs: 1100, blurb: 'Reads your row, races you, and saves specials for the kill.' },
};

export const GLYPH_PATHS = {
  flame: 'M50 6 C58 22 74 32 74 54 a24 24 0 1 1 -48 0 C26 38 38 30 42 20 C46 30 50 34 54 36 C52 24 50 16 50 6 Z',
  wave: 'M8 38 C22 22 34 22 48 38 C62 54 74 54 88 38 L88 56 C74 72 62 72 48 56 C34 40 22 40 8 56 Z M8 66 C22 54 34 54 48 66 C62 78 74 78 88 66 L88 80 C74 92 62 92 48 80 C34 68 22 68 8 80 Z',
  leaf: 'M82 14 C50 16 24 34 18 66 C16 78 20 86 24 88 C28 70 44 50 66 38 C48 56 34 74 30 88 C56 86 84 58 82 14 Z',
  sun: 'M50 24 a26 26 0 1 1 0 52 a26 26 0 1 1 0 -52 Z M50 2 L56 16 L44 16 Z M50 98 L56 84 L44 84 Z M2 50 L16 44 L16 56 Z M98 50 L84 44 L84 56 Z M16 16 L27 24 L19 31 Z M84 16 L81 31 L73 24 Z M16 84 L19 69 L27 76 Z M84 84 L73 76 L81 69 Z',
  swirl: 'M50 14 a36 36 0 1 1 -25 61 a26 26 0 1 0 25 -36 a16 16 0 1 1 -16 16 a8 8 0 1 0 8 -8 L50 14 Z',
  diamond: 'M50 6 L88 38 L50 94 L12 38 Z M12 38 L88 38 M50 6 L34 38 L50 94 M50 6 L66 38 L50 94',
  bolt: 'M56 4 L22 54 L44 54 L36 96 L78 42 L54 42 Z',
};

export function glyphSvg(glyph, color, size) {
  const path = GLYPH_PATHS[glyph] || GLYPH_PATHS.sun;
  const stroke = glyph === 'diamond' ? ` fill="none" stroke="${color}" stroke-width="5"` : ` fill="${color}"`;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><path d="${path}"${stroke}/></svg>`;
}
