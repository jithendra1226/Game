export const LANES = [-2.6, 0, 2.6];
export const LANE_WIDTH = 2.6;
export const ROAD_WIDTH = 8.8;

export const PHYSICS = {
  GRAVITY: -42,
  JUMP_VELOCITY: 14.9,
  FAST_FALL_VELOCITY: -26,
  SLIDE_DURATION: 0.68,
  LANE_SWITCH_SPEED: 14.5,
  COYOTE_TIME: 0.09,
  JUMP_BUFFER: 0.13,
  START_SPEED: 16.5,
  MAX_SPEED: 38.0,
  SPEED_RAMP_PER_SEC: 0.24,
  RUNNER_STAND_HEIGHT: 1.85,
  RUNNER_SLIDE_HEIGHT: 0.85,
  RUNNER_RADIUS: 0.42,
};

export const POWERUP_DURATIONS = {
  magnet: 9.0,
  shield: 14.0,
  boost: 8.0,
};

export const SEGMENT_LENGTH = 36;
export const VISIBLE_SEGMENTS_AHEAD = 6;
export const SEGMENTS_BEHIND_KEEP = 1;

export const STORAGE_KEY = 'skyline_sprint_save_v1';

export const ZONES = [
  {
    id: 'downtown',
    name: 'SUNNY BOULEVARD',
    lengthSegments: 5,
    skyColor: 0x5cc8ff,
    fogColor: 0x9ae0ff,
    sunColor: 0xfff5db,
    hemiSky: 0x8be0ff,
    hemiGround: 0x4b5563,
    ambientInt: 0.72,
    sunInt: 1.35,
  },
  {
    id: 'construction',
    name: 'METRO WORKS',
    lengthSegments: 5,
    skyColor: 0x74b9ff,
    fogColor: 0xb8dcff,
    sunColor: 0xffe4b5,
    hemiSky: 0x99d6ff,
    hemiGround: 0x6b5b4d,
    ambientInt: 0.72,
    sunInt: 1.32,
  },
  {
    id: 'market',
    name: 'LANTERN MARKET',
    lengthSegments: 5,
    skyColor: 0xff9a76,
    fogColor: 0xffc7a2,
    sunColor: 0xffdfba,
    hemiSky: 0xffb899,
    hemiGround: 0x5d4352,
    ambientInt: 0.76,
    sunInt: 1.28,
  },
  {
    id: 'railway',
    name: 'SKYLINE EXPRESS',
    lengthSegments: 5,
    skyColor: 0x4ea8de,
    fogColor: 0x90e0ef,
    sunColor: 0xfff4d9,
    hemiSky: 0x72efdd,
    hemiGround: 0x3b4252,
    ambientInt: 0.72,
    sunInt: 1.34,
  },
  {
    id: 'tunnel',
    name: 'NEON UNDERPASS',
    lengthSegments: 4,
    skyColor: 0x161b33,
    fogColor: 0x1f2544,
    sunColor: 0x9bb1ff,
    hemiSky: 0x4cc9f0,
    hemiGround: 0x1d1e33,
    ambientInt: 0.85,
    sunInt: 0.65,
  },
];
