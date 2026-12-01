// The world: the starfield, the relay core, the wave spawner and every rule that ties the pieces
// together: collisions, kills and the combo multiplier, energy cells and credits, powers, core
// hull and lives. step() advances one fixed step and returns events as bit flags; it never draws
// and never touches the browser.
import { CELL, COMBO, CORE, CREDITS, FIELD, LIVES, MAX_LIVES, PALETTE, PLAYER, POWER, POWER_SHIELD, POWER_SPREAD, WAVE } from './config.js';
import { between } from './random.js';
import { createEffects, clearEffects, explode, flash, floatText, shake, spray, updateEffects } from './effects.js';
import { createPlayer, isProtected, resetPlayer, updatePlayer } from './player.js';
import { updateBullets } from './bullets.js';
import { buildWavePlan, CARRIER, makeDrone, SPLITTER, splitDrone, updateDrones, waveHeadline } from './drones.js';
import {
  EV_BIG_KILL, EV_CARRIER, EV_CORE_HIT, EV_KILL, EV_LIFE_LOST, EV_ONE_UP, EV_OVER, EV_PICKUP,
  EV_PLAYER_HIT, EV_POWER, EV_SHIELD_BREAK, EV_WAVE_CLEAR,
} from './events.js';

const STAR_LAYERS = [
  { count: 90, speed: 14, size: 1, alpha: 0.45, drift: 0.01 },
  { count: 50, speed: 38, size: 1.6, alpha: 0.7, drift: 0.025 },
  { count: 22, speed: 90, size: 2.4, alpha: 1, drift: 0.05 },
];

const DRONE_COLORS = { diver: PALETTE.orange, weaver: PALETTE.magenta, splitter: PALETTE.orange, mini: PALETTE.amber, carrier: PALETTE.magenta };

function createStarfield(random) {
  const stars = [];
  for (let layer = 0; layer < STAR_LAYERS.length; layer += 1) {
    for (let index = 0; index < STAR_LAYERS[layer].count; index += 1) {
      stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, layer, twinkle: random() * Math.PI * 2 });
    }
  }
  return stars;
}

export { STAR_LAYERS };

export function createWorld(random) {
  const state = {
    time: 0,
    stars: createStarfield(random),
    player: createPlayer(),
    core: { hull: CORE.hull, hitFlash: 0, pulse: 0 },
    drones: [],
    bullets: [],
    shots: [],
    cells: [],
    powers: [],
    effects: createEffects(),
    plan: [],
    planIndex: 0,
    waveTime: 0,
    wave: 1,
    banner: { title: '', subtitle: '', time: 0 },
    score: 0,
    lives: LIVES,
    credits: 0,
    combo: { chain: 0, multiplier: 1, timer: 0, best: 1 },
    coreHitsThisWave: 0,
    stats: { kills: 0, cells: 0, lowCatches: 0 },
    godMode: false,
    over: false,
  };

  function reset() {
    resetPlayer(state.player);
    state.player.invulnerable = 0;
    state.core.hull = CORE.hull;
    state.core.hitFlash = 0;
    state.drones.length = 0;
    state.bullets.length = 0;
    state.shots.length = 0;
    state.cells.length = 0;
    state.powers.length = 0;
    clearEffects(state.effects);
    state.score = 0;
    state.lives = LIVES;
    state.credits = 0;
    state.combo.chain = 0;
    state.combo.multiplier = 1;
    state.combo.timer = 0;
    state.combo.best = 1;
    state.stats.kills = 0;
    state.stats.cells = 0;
    state.stats.lowCatches = 0;
    state.over = false;
    startWave(1);
  }

  /** Arm wave `wave`: its spawn plan, its banner and a fresh core-hit count for the perfect bonus. */
  function startWave(wave) {
    state.wave = wave;
    state.plan = buildWavePlan(wave, random);
    state.planIndex = 0;
    state.waveTime = -WAVE.bannerTime * 0.6;
    state.coreHitsThisWave = 0;
    state.banner.title = `WAVE ${wave}`;
    state.banner.subtitle = waveHeadline(wave);
    state.banner.time = WAVE.bannerTime;
  }

  function breakCombo() {
    state.combo.chain = 0;
    state.combo.multiplier = 1;
    state.combo.timer = 0;
  }

  function award(points, x, y, color, size) {
    const value = points * state.combo.multiplier;
    state.score += value;
    floatText(state.effects, x, y, state.combo.multiplier > 1 ? `${value} x${state.combo.multiplier}` : String(value), color, size);
  }

  function dropLoot(drone) {
    const carrier = drone.type === CARRIER;
    const cells = carrier ? 8 : random() < CELL.dropChance + (drone.type === SPLITTER ? 0.3 : 0) ? 1 : 0;
    for (let index = 0; index < cells; index += 1) {
      state.cells.push({ x: drone.x + (carrier ? between(random, -70, 70) : 0), y: drone.y, phase: random() * 6.28, speed: CELL.speed * between(random, 0.9, 1.25) });
    }
    if (carrier || random() < POWER.dropChance) {
      state.powers.push({ x: drone.x, y: drone.y, kind: random() < 0.5 ? POWER_SPREAD : POWER_SHIELD, age: 0 });
    }
  }

  function killDrone(drone) {
    drone.alive = false;
    state.stats.kills += 1;
    const combo = state.combo;
    combo.chain += 1;
    combo.timer = COMBO.window;
    combo.multiplier = Math.min(COMBO.max, 1 + Math.floor(combo.chain / COMBO.killsPerStep));
    combo.best = Math.max(combo.best, combo.multiplier);
    const color = DRONE_COLORS[drone.type];
    const big = drone.type === CARRIER;
    explode(state.effects, random, drone.x, drone.y, color, big ? 140 : drone.type === SPLITTER ? 40 : 24, big ? 2.2 : 1);
    if (big) {
      shake(state.effects, 0.7, 14);
      flash(state.effects, 0.25, PALETTE.cream);
    }
    award(drone.points, drone.x, drone.y - 10, big ? PALETTE.amber : PALETTE.cream, big ? 34 : 20);
    if (drone.type === SPLITTER) splitDrone(state, drone, random);
    dropLoot(drone);
    return big ? EV_BIG_KILL | EV_KILL : EV_KILL;
  }

  function loseLife() {
    state.lives -= 1;
    breakCombo();
    if (state.lives <= 0 && !state.godMode) {
      state.lives = 0;
      state.over = true;
      return EV_LIFE_LOST | EV_OVER;
    }
    if (state.lives <= 0) state.lives = 1;
    return EV_LIFE_LOST;
  }

  function hitPlayer() {
    const player = state.player;
    if (isProtected(player)) return 0;
    if (player.shield > 0) {
      player.shield = 0;
      player.invulnerable = 0.8;
      explode(state.effects, random, player.x, player.y, PALETTE.cyan, 30);
      return EV_SHIELD_BREAK;
    }
    explode(state.effects, random, player.x, player.y, PALETTE.cyan, 60, 1.4);
    flash(state.effects, 0.3, PALETTE.danger);
    shake(state.effects, 0.4, 9);
    state.shots.length = 0;
    const events = EV_PLAYER_HIT | loseLife();
    if (!state.over) {
      // Respawn where the ship went down, so the player never loses track of it.
      const x = player.x;
      const y = Math.max(player.y, 520);
      resetPlayer(player);
      player.x = x;
      player.y = y;
    }
    return events;
  }

  function hitCore(drone) {
    // A staged screenshot's protected run keeps its core whole (see shots.js).
    if (state.godMode) return 0;
    state.core.hull -= 1;
    state.core.hitFlash = 0.5;
    state.coreHitsThisWave += 1;
    explode(state.effects, random, drone.x, drone.y, PALETTE.danger, 36, 1.3);
    shake(state.effects, 0.55, 12);
    flash(state.effects, 0.22, PALETTE.danger);
    floatText(state.effects, CORE.x, CORE.y - 70, state.core.hull > 0 ? `CORE BREACH ${state.core.hull}/3` : 'CORE DOWN', PALETTE.danger, 24);
    let events = EV_CORE_HIT;
    if (state.core.hull <= 0) {
      state.core.hull = CORE.hull;
      events |= loseLife();
    }
    return events;
  }

  function collideBullets() {
    let events = 0;
    const drones = state.drones;
    for (const bullet of state.bullets) {
      if (!bullet.alive) continue;
      for (const drone of drones) {
        if (!drone.alive) continue;
        const reach = drone.radius + bullet.radius;
        const dx = drone.x - bullet.x;
        const dy = drone.y - bullet.y;
        if (dx * dx + dy * dy > reach * reach) continue;
        bullet.alive = false;
        drone.hp -= 1;
        drone.hitFlash = 0.08;
        spray(state.effects, random, bullet.x, bullet.y, Math.PI / 2, 0.9, PALETTE.cream, 3);
        if (drone.hp <= 0) events |= killDrone(drone);
        break;
      }
    }
    return events;
  }

  function collideShip() {
    const player = state.player;
    let events = 0;
    for (const drone of state.drones) {
      if (!drone.alive) continue;
      const reach = drone.radius + PLAYER.radius - 4;
      if (Math.hypot(drone.x - player.x, drone.y - player.y) > reach) continue;
      if (isProtected(player)) continue;
      if (drone.type !== CARRIER) {
        events |= killDrone(drone);
      }
      events |= hitPlayer();
      if (state.over) return events;
    }
    for (const shot of state.shots) {
      if (!shot.alive) continue;
      if (Math.hypot(shot.x - player.x, shot.y - player.y) > shot.radius + PLAYER.radius - 5) continue;
      if (isProtected(player)) continue;
      shot.alive = false;
      events |= hitPlayer();
      if (state.over) return events;
    }
    return events;
  }

  function updatePickups(dt) {
    const player = state.player;
    let events = 0;
    let kept = 0;
    for (const cell of state.cells) {
      cell.y += cell.speed * dt;
      cell.phase += dt * 3;
      cell.x += Math.sin(cell.phase) * 18 * dt;
      if (cell.y > FIELD.height + 20) continue;
      if (Math.hypot(cell.x - player.x, cell.y - player.y) < PLAYER.catchRadius) {
        const low = cell.y >= CELL.lowZoneY;
        const points = CELL.points * (low ? CELL.lowBonus : 1);
        state.score += points * state.combo.multiplier;
        state.stats.cells += 1;
        if (low) state.stats.lowCatches += 1;
        floatText(state.effects, cell.x, cell.y - 16, low ? `LOW CATCH +${points * state.combo.multiplier}` : `+${points * state.combo.multiplier}`, PALETTE.cell, low ? 22 : 18);
        spray(state.effects, random, cell.x, cell.y, -Math.PI / 2, 1.4, PALETTE.cell, 8);
        state.credits += 1;
        if (state.credits >= CREDITS.perLife) {
          state.credits -= CREDITS.perLife;
          if (state.lives < MAX_LIVES) state.lives += 1;
          floatText(state.effects, player.x, player.y - 40, '1UP', PALETTE.cyan, 30);
          events |= EV_ONE_UP;
        }
        events |= EV_PICKUP;
        continue;
      }
      state.cells[kept] = cell;
      kept += 1;
    }
    state.cells.length = kept;

    kept = 0;
    for (const power of state.powers) {
      power.y += POWER.speed * dt;
      power.age += dt;
      if (power.y > FIELD.height + 20) continue;
      if (Math.hypot(power.x - player.x, power.y - player.y) < PLAYER.catchRadius + 4) {
        if (power.kind === POWER_SPREAD) player.spread = POWER.spreadTime;
        else player.shield = POWER.shieldTime;
        floatText(state.effects, power.x, power.y - 20, power.kind === POWER_SPREAD ? 'SPREAD SHOT' : 'SHIELD UP', PALETTE.cyan, 24);
        explode(state.effects, random, power.x, power.y, PALETTE.cyan, 18, 0.7);
        events |= EV_POWER;
        continue;
      }
      state.powers[kept] = power;
      kept += 1;
    }
    state.powers.length = kept;
    return events;
  }

  function spawnFromPlan() {
    let events = 0;
    while (state.planIndex < state.plan.length && state.plan[state.planIndex].time <= state.waveTime) {
      const entry = state.plan[state.planIndex];
      state.planIndex += 1;
      const y = entry.type === CARRIER ? -80 : -30;
      state.drones.push(makeDrone(entry.type, entry.x, y, state.wave, random));
      if (entry.type === CARRIER) events |= EV_CARRIER;
    }
    return events;
  }

  /** True once every planned drone has spawned and none is left alive. */
  function waveDone() {
    return state.planIndex >= state.plan.length && state.drones.length === 0;
  }

  /**
   * One fixed step. `controls` steers the ship (see input.js); `spawning` is off while the
   * wave-clear screen counts down, so cells still fall and the ship still flies.
   */
  function step(dt, controls, spawning) {
    let events = 0;
    state.time += dt;
    state.waveTime += dt;
    state.core.pulse += dt;
    state.core.hitFlash = Math.max(0, state.core.hitFlash - dt);
    state.banner.time = Math.max(0, state.banner.time - dt);
    if (state.combo.timer > 0) {
      state.combo.timer = Math.max(0, state.combo.timer - dt);
      if (state.combo.timer === 0) breakCombo();
    }

    events |= updatePlayer(state, controls, dt);
    if (spawning) events |= spawnFromPlan();
    events |= updateDrones(state, dt, random);
    updateBullets(state, dt);
    events |= collideBullets();
    for (const drone of state.drones) {
      if (drone.reachedCore) {
        drone.reachedCore = false;
        events |= hitCore(drone);
        if (state.over) break;
      }
    }
    if (!state.over) events |= collideShip();
    if (!state.over) events |= updatePickups(dt);
    state.drones = state.drones.filter((drone) => drone.alive && drone.y < FIELD.height + 80);
    updateEffects(state.effects, dt);

    if (!state.over && spawning && waveDone()) {
      const bonus = state.core.hull * WAVE.clearBonusPerHull * state.wave + (state.coreHitsThisWave === 0 ? WAVE.perfectBonus : 0);
      state.score += bonus;
      state.clearBonus = bonus;
      state.perfect = state.coreHitsThisWave === 0;
      events |= EV_WAVE_CLEAR;
    }
    return events;
  }

  /** The drifting attract-mode backdrop of the title screen: stars and core only. */
  function idle(dt) {
    state.time += dt;
    state.core.pulse += dt;
    updateEffects(state.effects, dt);
  }

  reset();
  return { state, reset, startWave, step, idle, waveDone };
}
