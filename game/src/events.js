// What a simulation step reports back, as bit flags: the loop turns them into sounds, screen
// changes and announcements, so the rules never need to know about audio or screens.

export const EV_SHOT = 1;
export const EV_KILL = 2;
export const EV_BIG_KILL = 4;
export const EV_PICKUP = 8;
export const EV_POWER = 16;
export const EV_CORE_HIT = 32;
export const EV_PLAYER_HIT = 64;
export const EV_LIFE_LOST = 128;
export const EV_WAVE_CLEAR = 256;
export const EV_OVER = 512;
export const EV_DASH = 1024;
export const EV_ONE_UP = 2048;
export const EV_SHIELD_BREAK = 4096;
export const EV_ENEMY_SHOT = 8192;
export const EV_CARRIER = 16384;
