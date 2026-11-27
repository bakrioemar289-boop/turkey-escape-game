// Turkey Run: Thanksgiving Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 648 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// How far the turkey must run to escape Thanksgiving dinner, in metres.
export const ESCAPE_DISTANCE = 600;

export const PLAYER = {
  width: 64,
  height: 56,
  speed: 520,
  jumpSpeed: 780,
  gravity: 2100,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const KNIFE = {
  minWidth: 34,
  maxWidth: 96,
  height: 42,
  speed: 250,
  speedPerLevel: 28,
  speedJitter: 80,
  interval: 0.6,
  intervalScale: 0.9,
  minInterval: 0.16,
  dodgePoints: 1,
};

export const CORN = {
  size: 26,
  speed: 200,
  speedPerLevel: 12,
  interval: 1.5,
  intervalJitter: 0.9,
  points: 10,
};

// The farmer walks the ground and chases the turkey. He appears from stage 2 on.
export const FARMER = {
  width: 58,
  height: 92,
  walkSpeed: 150,
  chaseSpeed: 265,
  speedPerLevel: 12,
  interval: 9,
  intervalScale: 0.9,
  minInterval: 5,
};

// The oven sits on the ground in the kitchen stage; the turkey must jump over it.
export const OVEN = {
  width: 96,
  height: 84,
  interval: 7,
  intervalScale: 0.92,
  minInterval: 4,
};

// Seconds of play per level; speeds and spawn rates stop growing at the last level.
export const LEVEL = { seconds: 20, max: 9 };

// The three stages of the escape: farmyard, barn, kitchen. The stage changes the
// backdrop, the hazards on the field and the name the HUD shows.
export const STAGES = [
  { name: 'Farmyard', sky: '#f2a65a', far: '#c97e46', ground: '#7a5230', grass: '#5d7a35', until: 2 },
  { name: 'Barn', sky: '#e08a4c', far: '#8a5a3b', ground: '#6b4a2f', grass: '#6b5a2e', until: 4 },
  { name: 'Kitchen', sky: '#d96f3f', far: '#7a4a3a', ground: '#5d4038', grass: '#7a6a4a', until: 99 },
];

// How many falling things can exist at once; the pool is allocated once, at boot.
export const POOL_SIZE = 72;

export const PALETTE = {
  backdrop: '#241812',
  panel: '#2e2118',
  panelEdge: '#c97e46',
  text: '#fdf3e3',
  muted: '#e8c99a',
  accent: '#f2c94c',
  danger: '#e5534b',
  good: '#7fb069',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3f24',
  tail: ['#b85c28', '#d2691e', '#e8a33c', '#c94f2e'],
  head: '#f4ede1',
  wattle: '#e5534b',
  beak: '#f2a93b',
  knife: '#dfe3ea',
  knifeEdge: '#aab2c0',
  handle: '#5d3a1a',
  corn: '#f2c94c',
  cornLeaf: '#5d7a35',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b4a6b',
  farmerSkin: '#e8b88a',
  farmerHat: '#f2d06b',
  ovenBody: '#4a4a52',
  ovenDoor: '#2e2e36',
  ovenGlow: '#ff9a3c',
  hay: '#e8c25a',
  pumpkin: '#e8722a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Where the best score is kept between visits (this browser only).
export const BEST_KEY = 'turkey-run.best';
