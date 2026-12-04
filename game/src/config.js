// The single place that holds every tuning constant for STARFALL SURVEY, an original space exploration game.
export const FIELD = { width: 960, height: 540 };

export const STEP = 1 / 60;

export const SHIP = {
  radius: 10,
  accel: 720,
  maxSpeed: 255,
  drag: 1.6,
  scanRange: 92,
  scanTime: 2.4,
  boltSpeed: 430,
  boltCooldown: 0.22,
  invulnTime: 1.2
};

export const HULL_MAX = 100;

export const FUEL_MAX = 100;

export const FUEL_BURN = 3.4;

export const FUEL_IDLE = 0.3;

export const PLANET_COUNT = 7;

export const ASTEROID_COUNT = 13;

export const ASTEROID_DAMAGE = 12;

export const CRYSTAL_FUEL = 16;

export const STORM = {
  firstAt: 24,
  interval: 27,
  warnTime: 3,
  duration: 5.5,
  damagePerSec: 10,
  shelterPad: 30
};

export const SCORE = {
  survey: 300,
  crystal: 25,
  asteroid: 40,
  winBonusHull: 5,
  winBonusFuel: 2
};

export const PLANET_TYPES = [
  { key: 'ember', label: 'Ember World', color: '#ff8a5c', dark: '#7a2d16', data: [10, 22], isotope: [2, 6], relicChance: 0.1 },
  { key: 'frost', label: 'Frost World', color: '#aee7ff', dark: '#2c5d7a', data: [12, 24], isotope: [1, 4], relicChance: 0.15 },
  { key: 'verdant', label: 'Verdant World', color: '#7dff9a', dark: '#1e6b34', data: [14, 26], isotope: [0, 3], relicChance: 0.2 },
  { key: 'crystal', label: 'Crystal World', color: '#d9a5ff', dark: '#5b2a86', data: [8, 18], isotope: [5, 11], relicChance: 0.25 },
  { key: 'ruins', label: 'Ancient Ruins', color: '#ffd479', dark: '#7a5a1c', data: [16, 30], isotope: [2, 5], relicChance: 0.65 }
];

export const NAME_A = ['Ves', 'On', 'Tar', 'Kel', 'Mir', 'Zor', 'An', 'Bel', 'Cor', 'Dra', 'Hel', 'Ix'];

export const NAME_B = ['kar', 'dru', 'mir', 'essa', 'ion', 'ara', 'uun', 'ek', 'oth', 'is', 'ara', 'ym'];

export const NAME_SUFFIX = ['', ' Prime', ' II', ' III', ' Minor', ' Major', ''];

export const COLORS = {
  bg: '#050914',
  star: '#ffd97a',
  ship: '#8ef6ff',
  shipCore: '#ffffff',
  bolt: '#aefcff',
  asteroid: '#9aa3b2',
  asteroidDark: '#565f6e',
  crystal: '#5ffbe0',
  data: '#6ee7ff',
  isotope: '#c792ff',
  relic: '#ffd166',
  text: '#eaf6ff',
  dimText: '#8fa8c8',
  danger: '#ff5d73',
  good: '#69f0ae',
  panel: 'rgba(8, 18, 38, 0.72)',
  panelEdge: 'rgba(120, 190, 255, 0.35)'
};
