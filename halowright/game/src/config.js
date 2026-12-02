// View, colours, timings and scoring for Halowright.
// The playfield is a fixed 1280 by 720 cabinet frame; the page letterboxes it.

export const VIEW = Object.freeze({
  width: 1280,
  height: 720,
});

export const CORE = Object.freeze({
  x: 640,
  y: 404,
});

export const RIM_RADIUS = 248;
export const ORBIT_RADIUS = 336;
export const SOCKET_RADIUS = 318;
export const WRIGHT_RADIUS = 226;

export const STEP = 1 / 120;
export const MAX_FRAME = 1 / 20;

export const WRIGHT = Object.freeze({
  walkSpeed: 2.15,
  bodyRadius: 16,
  fireCooldown: 0.16,
  invulnTime: 1.15,
  maxLives: 3,
});

export const RIVET = Object.freeze({
  speed: 720,
  radius: 5,
  life: 0.85,
  maxInFlight: 3,
});

export const PLATE = Object.freeze({
  arc: 0.42,
  socketArc: 0.16,
  thickness: 22,
  diveSpeed: 86,
  temperRise: 0.22,
  peakStart: 0.78,
  peakEnd: 1.06,
  overheat: 1.22,
  patience: 7.4,
});

export const SCORE = Object.freeze({
  coldPin: 120,
  peakPin: 320,
  latePin: 70,
  divePin: 420,
  twinBonus: 180,
  waveClear: 500,
  perfectRing: 900,
  comboWindow: 3.2,
  comboStep: 0.25,
  comboCap: 4,
});

export const COLOUR = Object.freeze({
  void: '#100c09',
  umber: '#1c1510',
  soot: '#2a2118',
  brass: '#c9a35a',
  brassDeep: '#8a6a33',
  iron: '#6a6258',
  linen: '#e8d7b8',
  cream: '#f4ead4',
  patina: '#3f6d66',
  patinaLight: '#7eb0a6',
  ember: '#d46a2c',
  gold: '#f0c36a',
  crimson: '#c43c2b',
  slag: '#ff8750',
  spark: '#fff4da',
  ink: '#070504',
  warning: '#ffd36a',
});

export const SCREEN = Object.freeze({
  TITLE: 'title',
  PLAY: 'play',
  OVER: 'over',
});
