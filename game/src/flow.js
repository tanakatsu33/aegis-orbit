// The game's state machine: TITLE -> PLAY <-> WAVE CLEAR -> ... -> GAME OVER -> PLAY, with PAUSED
// beside PLAY. It owns the screen and the clear countdown and steps the world accordingly; the
// browser loop (main.js) and the screenshot stager (shots.js) both drive the game through it.
import { WAVE } from './config.js';
import { EV_OVER, EV_WAVE_CLEAR } from './events.js';
import { SCREEN_CLEAR, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function createFlow(world) {
  const flow = { screen: SCREEN_TITLE, clearTimer: 0 };

  /** A fresh run from wave 1: used by the title's start and the instant restart. */
  function start() {
    world.reset();
    flow.screen = SCREEN_PLAY;
    flow.clearTimer = 0;
  }

  function togglePause() {
    if (flow.screen === SCREEN_PLAY || flow.screen === SCREEN_CLEAR) {
      flow.resume = flow.screen;
      flow.screen = SCREEN_PAUSED;
    } else if (flow.screen === SCREEN_PAUSED) flow.screen = flow.resume ?? SCREEN_PLAY;
  }

  /** One fixed step of whatever screen is up; returns the world's events. */
  function step(dt, controls) {
    if (flow.screen === SCREEN_TITLE || flow.screen === SCREEN_OVER) {
      world.idle(dt);
      return 0;
    }
    if (flow.screen === SCREEN_PAUSED) return 0;
    const clearing = flow.screen === SCREEN_CLEAR;
    const events = world.step(dt, controls, !clearing);
    if (events & EV_OVER) {
      flow.screen = SCREEN_OVER;
      return events;
    }
    if (!clearing && events & EV_WAVE_CLEAR) {
      flow.screen = SCREEN_CLEAR;
      flow.clearTimer = WAVE.clearTime;
    } else if (clearing) {
      flow.clearTimer -= dt;
      if (flow.clearTimer <= 0) {
        world.startWave(world.state.wave + 1);
        flow.screen = SCREEN_PLAY;
      }
    }
    return events;
  }

  flow.start = start;
  flow.step = step;
  flow.togglePause = togglePause;
  return flow;
}
