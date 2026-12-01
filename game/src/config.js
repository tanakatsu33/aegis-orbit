// Every tuning number and colour of AEGIS ORBIT in one place. The playfield is a fixed 1280x720
// logical area that the renderer scales to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  speed: 480,
  minY: 250,
  maxY: 690,
  fireInterval: 0.11,
  bulletSpeed: 920,
  dashSpeed: 1350,
  dashTime: 0.16,
  dashInvulnerable: 0.42,
  dashCooldown: 1.4,
  respawnInvulnerable: 2.2,
  catchRadius: 30,
};

export const LIVES = 3;
export const MAX_LIVES = 6;

/** The relay core the ring guardian protects: three hull hits cost a life and the hull is rebuilt. */
export const CORE = { x: 640, y: 682, radius: 38, hull: 3 };

/** Kills inside the window chain; every `killsPerStep` chained kills add one to the multiplier. */
export const COMBO = { window: 2.4, killsPerStep: 3, max: 8 };

/** Energy cells: caught cells are credits; a full bank of credits buys an extra ship. */
export const CELL = { radius: 10, speed: 105, points: 50, dropChance: 0.34, lowZoneY: 560, lowBonus: 2 };
export const CREDITS = { perLife: 25 };

export const POWER = { dropChance: 0.07, radius: 15, speed: 85, spreadTime: 10, shieldTime: 12 };
export const POWER_SPREAD = 'spread';
export const POWER_SHIELD = 'shield';

export const DRONE = {
  diver: { hp: 1, radius: 16, speed: 175, points: 100 },
  weaver: { hp: 2, radius: 17, speed: 105, points: 150, amplitude: 95, fireMin: 1.7, fireMax: 3.4 },
  splitter: { hp: 4, radius: 23, speed: 70, points: 250 },
  mini: { hp: 1, radius: 10, speed: 240, points: 60 },
  carrier: { hp: 70, radius: 66, speed: 60, points: 5000, spawnInterval: 2.3, fireInterval: 1.9 },
};

export const ENEMY_SHOT = { speed: 270, radius: 6 };

export const WAVE = {
  bannerTime: 2.4,
  clearTime: 2.6,
  carrierEvery: 5,
  speedPerWave: 0.07,
  maxSpeedScale: 2.1,
  clearBonusPerHull: 300,
  perfectBonus: 1000,
};

export const PALETTE = {
  space: '#050817',
  spaceHigh: '#0c1538',
  navy: '#141f4a',
  ring: '#2a3c7a',
  cyan: '#3ff6ff',
  cyanDeep: '#0fa7c9',
  magenta: '#ff2fa8',
  orange: '#ff8a1f',
  amber: '#ffc23d',
  cream: '#fff1d0',
  creamDim: '#b9ad94',
  danger: '#ff3355',
  cell: '#ffe27a',
  white: '#ffffff',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const MONO = '"Consolas", "Menlo", "DejaVu Sans Mono", monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'aegis-orbit.best';
