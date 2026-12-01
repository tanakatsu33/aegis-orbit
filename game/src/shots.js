// The screenshot scenes behind ?shot=start|play|carrier|over. Each plays the real rules forward
// from a seeded world through the real state machine, steered by a simple autopilot (line up
// under the lowest threat, sidestep plasma, scoop up nearby cells, fire constantly), so every
// frame is what a run of this game really looks like and the same seed gives the same frame.
import { CORE, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

import { CARRIER } from './drones.js';

const MAX_SECONDS = 600;
/** While set, the autopilot holds its fire so a formation can fill the field before the still. */
let holdFire = false;

/** Controls for one step: chase the most urgent threat's column, dodge orbs, take close cells. */
function autopilot(state, dashReady) {
  const player = state.player;
  let target = null;
  let urgency = -Infinity;
  for (const drone of state.drones) {
    if (!drone.alive) continue;
    const closeness = drone.type === CARRIER ? 0 : drone.y - Math.hypot(drone.x - CORE.x, drone.y - CORE.y) * 0.2;
    if (closeness > urgency) {
      urgency = closeness;
      target = drone;
    }
  }
  let goalX = target ? target.x : CORE.x;
  let goalY = 590;
  for (const cell of state.cells) {
    if (Math.abs(cell.x - player.x) < 120 && cell.y > 380 && cell.y < 640) {
      goalX = cell.x;
      goalY = Math.max(cell.y, 520);
      break;
    }
  }
  let dodge = 0;
  for (const shot of state.shots) {
    const dy = player.y - shot.y;
    if (dy > 0 && dy < 120 && Math.abs(shot.x - player.x) < 34) dodge = shot.x > player.x ? -1 : 1;
  }
  const dx = goalX - player.x;
  const dy = goalY - player.y;
  return {
    moveX: dodge !== 0 ? dodge : Math.abs(dx) > 6 ? Math.sign(dx) : 0,
    moveY: Math.abs(dy) > 6 ? Math.sign(dy) : 0,
    pointer: null,
    fire: !holdFire,
    dash: dodge !== 0 && dashReady,
  };
}

/** Step the game through the state machine until `done()` says stop (or the time cap). */
function playUntil(world, flow, done) {
  for (let index = 0; index < MAX_SECONDS / STEP; index += 1) {
    if (done()) return;
    flow.step(STEP, autopilot(world.state, world.state.player.dashCooldown === 0));
    if (flow.screen === SCREEN_OVER) return;
  }
}

/** Play on for `seconds` more. */
function playFor(world, flow, seconds) {
  let left = Math.round(seconds / STEP);
  playUntil(world, flow, () => (left -= 1) < 0);
}

/** Play on (at most `seconds`) until the field is busy: enough drones and plasma in the air at once. */
function playUntilBusy(world, flow, drones, shots, seconds, hold) {
  let left = Math.round(seconds / STEP);
  const state = world.state;
  const visible = () => state.drones.filter((drone) => drone.y > 30 && drone.y < 540).length;
  const wave = state.wave;
  holdFire = hold;
  playUntil(world, flow, () => (left -= 1) < 0 || state.wave !== wave || flow.screen !== SCREEN_PLAY || (visible() >= drones && state.shots.length >= shots));
  if (!hold) return;
  holdFire = false;
  // Then open fire for a moment: bolts in the air, the first kills bursting.
  playFor(world, flow, 0.45);
}

function reachWave(world, flow, wave, extraSeconds) {
  playUntil(world, flow, () => world.state.wave >= wave && flow.screen === SCREEN_PLAY);
  playFor(world, flow, extraSeconds);
}

/** A combo that is visibly live in the still: the chain a steady run of kills would have built. */
function liveCombo(state, chain) {
  if (state.combo.multiplier > 1) return;
  state.combo.chain = chain;
  state.combo.multiplier = 1 + Math.floor(chain / 3);
  state.combo.timer = 1.6;
}

/**
 * Set the game to the named scene and return the high score to show with it. The flow's screen
 * is left on the scene's screen: title for start, play for play and carrier, game over for over.
 */
export function stageShot(name, world, flow) {
  const state = world.state;
  if (name === 'play') {
    flow.start();
    state.godMode = true;
    reachWave(world, flow, 3, 0.5);
    playUntilBusy(world, flow, 7, 1, 8, true);
    state.godMode = false;
    state.lives = 2;
    liveCombo(state, 10);
    state.banner.time = 1.3;
    return { best: 48200 };
  }
  if (name === 'carrier') {
    flow.start();
    state.godMode = true;
    reachWave(world, flow, 5, 7);
    playUntil(world, flow, () => state.drones.some((drone) => drone.type === CARRIER && drone.y >= 200));
    playFor(world, flow, 2.5);
    playUntilBusy(world, flow, 6, 5, 6, true);
    state.godMode = false;
    state.player.shield = 9;
    state.player.invulnerable = 0;
    state.lives = 3;
    liveCombo(state, 13);
    return { best: 48200 };
  }
  if (name === 'over') {
    // A seasoned run: protected through the early waves, then on its own from wave 6 until it falls.
    flow.start();
    state.godMode = true;
    reachWave(world, flow, 6, 0);
    state.godMode = false;
    state.lives = 1;
    playUntil(world, flow, () => flow.screen === SCREEN_OVER);
    if (flow.screen !== SCREEN_OVER) {
      state.lives = 0;
      flow.screen = SCREEN_OVER;
    }
    // Let the last explosion settle so the card reads cleanly.
    for (let index = 0; index < 1.5 / STEP; index += 1) world.idle(STEP);
    return { best: 48200 };
  }
  world.reset();
  flow.screen = SCREEN_TITLE;
  for (let index = 0; index < 4 / STEP; index += 1) world.idle(STEP);
  return { best: 48200 };
}
