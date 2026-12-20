/** Meters, seconds, and the numbers from the morph brief. */

export const MAP_END = 8000;
export const REGION_LEN = 2000;
export const REGION_NAMES = ["숲", "눈", "사막", "용암"] as const;
export const CAVE_AT = 208;
export const CAVE_LEN = 22;
export const CAVE_ENTER = 20.2;
export const FOSSIL_AT = 5.2;
export const STEP_M = 0.75;
export const PEOPLE_PER_REGION = 1000;
export const PEOPLE = PEOPLE_PER_REGION * 4;
export const CAPACITY = 8000;
export const RESPAWN = 2;
export const BURN_AT = 3 * REGION_LEN + REGION_LEN / 2;
export const SKULL_AT = REGION_LEN + REGION_LEN / 2;
export const PLAY_UNLOCK = 300;
export const WONG_KILLS = 30;

export const HUMAN = {
  speed: 10,
  size: 1.5,
  hp: 10,
} as const;

export const KAIJU = {
  speed: 8,
  runSpeed: 13,
  size: 12,
  hp: 5000,
} as const;

export const GUN = { cooldown: 1, damage: 1, range: 10 };
export const SCRATCH = { cooldown: 5, damage: 30, range: 4 };
export const ROAR = { cooldown: 20, damage: 10, range: 30, duration: 5 };
export const RUN = { cooldown: 20, duration: 10 };
export const BEAM = { cooldown: 40, damage: 100, range: 10 };

export const BURN = {
  speed: 20,
  size: 60,
  hp: 3000,
} as const;

export const ETERNAL = { cooldown: 20, duration: 10 };
export const BLAST = { cooldown: 21, damage: 300, radius: 250, duration: 10, self: 100, size: 500 };
export const FIRE = { cooldown: 5, damage: 40, range: 40 };

export const WONG = { speed: 5, size: 21, hp: 2500 } as const;
export const BURP = { cooldown: 4, damage: 30, range: 40 };
export const SCREAM = { cooldown: 5, duration: 3 };
export const SLIME = { cooldown: 5, damage: 5, speed: 30, size: 10, life: 3 };

export const OOZE = { speed: 30, size: 50, hp: 10000 } as const;
export const SLASH = { cooldown: 3, damage: 20, range: 40 };
export const AWAKEN = { cooldown: 20, duration: 10, size: 2, damage: 5 };
export const GIGA = { cooldown: 4, duration: 5, speed: 2 };

export const NOTO = { speed: 49, size: 120, hp: 12000 } as const;
export const SPIN = { cooldown: 10, duration: 4, speed: 30, damage: 100, reach: 300 };
export const BUTT = { cooldown: 5, damage: 50, range: 100 };
export const NOTO_ROAR = { cooldown: 12, duration: 10 };

export const PERSON_HP = 12;

export const ROBOT = {
  hp: 100,
  speed: 5,
  size: 20,
  damage: 10,
  cooldown: 5,
  range: 20,
  count: 10,
} as const;
