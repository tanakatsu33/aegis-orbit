// The rogue salvage drones and the waves they come in. Four kinds, each with one readable job:
// divers hover, then plunge at the core; weavers snake down and spit plasma at the ship;
// splitters crawl at the core and burst into two minis when shot; and every fifth wave a carrier
// hangs over the field, launching drones and fanning plasma until it is broken.
import { CORE, DRONE, FIELD, WAVE } from './config.js';
import { between, pick } from './random.js';
import { fireEnemyShot } from './bullets.js';
import { EV_ENEMY_SHOT } from './events.js';

export const DIVER = 'diver';
export const WEAVER = 'weaver';
export const SPLITTER = 'splitter';
export const MINI = 'mini';
export const CARRIER = 'carrier';

const PATTERNS = ['column', 'vee', 'sweep', 'pincer', 'rain'];

/** How much faster everything moves on wave `wave`. */
export function speedScale(wave) {
  return Math.min(WAVE.maxSpeedScale, 1 + (wave - 1) * WAVE.speedPerWave);
}

/** The threat a wave introduces, shown on its banner. */
export function waveHeadline(wave) {
  if (wave % WAVE.carrierEvery === 0) return 'CARRIER APPROACHING';
  if (wave === 1) return 'DIVERS INBOUND';
  if (wave === 2) return 'NEW THREAT: WEAVERS';
  if (wave === 3) return 'NEW THREAT: SPLITTERS';
  const speed = `SPEED +${Math.round((speedScale(wave) - 1) * 100)}%`;
  if (wave >= TWIN_FROM) return `TWIN FORMATIONS · ${speed}`;
  return `${PATTERNS[wave % PATTERNS.length].toUpperCase()} ASSAULT · ${speed}`;
}

/** From this wave on, every group is flown twice at once, the second as its mirror image. */
const TWIN_FROM = 6;

function typesFor(wave) {
  if (wave === 1) return [DIVER];
  if (wave === 2) return [DIVER, DIVER, WEAVER];
  if (wave === 3) return [DIVER, WEAVER, SPLITTER];
  return [DIVER, DIVER, WEAVER, WEAVER, SPLITTER];
}

/** Where each drone of a group enters along the top edge, and how long after the group's start. */
function placeGroup(pattern, count, random) {
  const places = [];
  const centre = between(random, 360, 920);
  for (let index = 0; index < count; index += 1) {
    if (pattern === 'column') places.push({ x: centre, delay: index * 0.38 });
    else if (pattern === 'vee') {
      const side = index % 2 === 0 ? 1 : -1;
      const rank = Math.ceil(index / 2);
      places.push({ x: centre + side * rank * 64, delay: rank * 0.22 });
    } else if (pattern === 'sweep') places.push({ x: 140 + (index * 1000) / Math.max(1, count - 1), delay: index * 0.24 });
    else if (pattern === 'pincer') {
      const left = index % 2 === 0;
      const rank = Math.floor(index / 2);
      places.push({ x: left ? 110 + rank * 70 : FIELD.width - 110 - rank * 70, delay: rank * 0.3 });
    } else places.push({ x: between(random, 90, FIELD.width - 90), delay: index * 0.32 });
  }
  return places;
}

/**
 * The whole wave as a timed list of spawns: groups that each fly one pattern with one kind,
 * more groups, bigger groups and tougher kinds as waves climb, and a carrier every fifth wave.
 */
export function buildWavePlan(wave, random) {
  const plan = [];
  const carrierWave = wave % WAVE.carrierEvery === 0;
  const groups = carrierWave ? 2 + Math.floor(wave / 10) : 3 + Math.min(5, Math.floor(wave / 2));
  const size = Math.min(9, 4 + Math.floor(wave / 2));
  const types = typesFor(wave);
  let time = 0.2;
  if (carrierWave) plan.push({ time: 0.4, type: CARRIER, x: FIELD.width / 2 });
  for (let group = 0; group < groups; group += 1) {
    const pattern = PATTERNS[(wave + group * 2 + Math.floor(random() * 2)) % PATTERNS.length];
    const type = group === 0 && wave <= 3 ? types[types.length - 1] : pick(random, types);
    const count = type === SPLITTER ? Math.max(2, Math.floor(size / 2)) : size;
    const places = placeGroup(pattern, count, random);
    const offset = carrierWave ? 3 : 0;
    for (const place of places) {
      plan.push({ time: time + place.delay + offset, type, x: place.x });
      // The mirrored twin: same timing, reflected across the field, so the escalation reads as symmetry.
      if (wave >= TWIN_FROM && !carrierWave) plan.push({ time: time + place.delay + offset + 0.15, type, x: FIELD.width - place.x });
    }
    time += Math.max(2.4, 4.6 - wave * 0.18) + count * 0.12;
  }
  plan.sort((a, b) => a.time - b.time);
  return plan;
}

export function makeDrone(type, x, y, wave, random) {
  const spec = DRONE[type];
  const scale = speedScale(wave);
  const hp = type === CARRIER ? spec.hp + (wave / WAVE.carrierEvery - 1) * 25 : spec.hp + (type === SPLITTER && wave >= 8 ? 2 : 0);
  const hold = between(random, 0.6, 1.0);
  return {
    type,
    x,
    y,
    baseX: x,
    vx: 0,
    vy: spec.speed * scale,
    speed: spec.speed * scale,
    radius: spec.radius,
    hp,
    maxHp: hp,
    points: spec.points,
    age: 0,
    phase: random() * Math.PI * 2,
    mode: type === DIVER ? 'enter' : 'fly',
    hoverY: between(random, 110, 250),
    hold,
    holdTotal: hold,
    fireTimer: type === WEAVER ? between(random, DRONE.weaver.fireMin, DRONE.weaver.fireMax) : DRONE.carrier.fireInterval,
    spawnTimer: DRONE.carrier.spawnInterval,
    hitFlash: 0,
    alive: true,
    reachedCore: false,
  };
}

/** 0 while a diver is not about to plunge; rising to 1 as its hover runs out (the dive tell). */
export function diveWarning(drone) {
  if (drone.type !== DIVER || drone.mode !== 'hold') return 0;
  return 1 - Math.max(0, drone.hold) / drone.holdTotal;
}

/** The live drone closest to the core (carriers excluded): the one the player must deal with first. */
export function nearestThreat(drones) {
  let nearest = null;
  let best = Infinity;
  for (const drone of drones) {
    if (!drone.alive || drone.type === CARRIER || drone.y < 0) continue;
    const distance = Math.hypot(drone.x - CORE.x, drone.y - CORE.y);
    if (distance < best) {
      best = distance;
      nearest = drone;
    }
  }
  return nearest;
}

/** Steer toward the core at `speed`, turning by at most `turn` radians a second. */
function homeOnCore(drone, speed, turn, dt) {
  const want = Math.atan2(CORE.y - drone.y, CORE.x - drone.x);
  const have = Math.atan2(drone.vy, drone.vx);
  let delta = want - have;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const angle = have + Math.max(-turn * dt, Math.min(turn * dt, delta));
  drone.vx = Math.cos(angle) * speed;
  drone.vy = Math.sin(angle) * speed;
}

function updateDiver(drone, dt) {
  if (drone.mode === 'enter') {
    drone.y += drone.speed * dt;
    if (drone.y >= drone.hoverY) {
      drone.mode = 'hold';
      drone.vx = 0;
      drone.vy = 0;
    }
  } else if (drone.mode === 'hold') {
    drone.hold -= dt;
    drone.x = drone.baseX + Math.sin(drone.age * 9) * 3;
    if (drone.hold <= 0) {
      drone.mode = 'dive';
      const angle = Math.atan2(CORE.y - drone.y, CORE.x - drone.x);
      drone.vx = Math.cos(angle) * drone.speed * 2.1;
      drone.vy = Math.sin(angle) * drone.speed * 2.1;
    }
  } else {
    homeOnCore(drone, drone.speed * 2.1, 0.8, dt);
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
  }
}

function updateWeaver(state, drone, dt, random) {
  drone.y += drone.speed * dt;
  const pull = Math.max(0, (drone.y - 380) / 300);
  const sway = Math.sin(drone.age * 2.3 + drone.phase) * DRONE.weaver.amplitude * (1 - pull);
  drone.baseX += (CORE.x - drone.baseX) * pull * dt * 1.5;
  drone.x = drone.baseX + sway;
  drone.fireTimer -= dt;
  if (drone.fireTimer <= 0 && drone.y > 40 && drone.y < 460) {
    drone.fireTimer = between(random, DRONE.weaver.fireMin, DRONE.weaver.fireMax);
    fireEnemyShot(state, drone.x, drone.y + 10, state.player.x, state.player.y);
    return EV_ENEMY_SHOT;
  }
  return 0;
}

function updateCarrier(state, drone, dt, random) {
  let events = 0;
  if (drone.y < 210) drone.y += 50 * dt;
  drone.x = FIELD.width / 2 + Math.sin(drone.age * 0.45) * 380;
  drone.spawnTimer -= dt;
  if (drone.spawnTimer <= 0 && drone.y >= 160) {
    drone.spawnTimer = DRONE.carrier.spawnInterval / Math.min(1.6, speedScale(state.wave));
    const type = random() < 0.6 ? DIVER : WEAVER;
    const child = makeDrone(type, drone.x + between(random, -40, 40), drone.y + 40, state.wave, random);
    child.hoverY = drone.y + between(random, 70, 160);
    child.baseX = child.x;
    state.drones.push(child);
  }
  drone.fireTimer -= dt;
  if (drone.fireTimer <= 0 && drone.y >= 160) {
    drone.fireTimer = DRONE.carrier.fireInterval;
    for (let index = -2; index <= 2; index += 1) fireEnemyShot(state, drone.x, drone.y + 46, state.player.x, state.player.y, index * 0.2, 0.9);
    events |= EV_ENEMY_SHOT;
  }
  return events;
}

/** Move every drone one step. A drone that touches the core is flagged `reachedCore` for the world. */
export function updateDrones(state, dt, random) {
  let events = 0;
  const drones = state.drones;
  for (let index = 0; index < drones.length; index += 1) {
    const drone = drones[index];
    if (!drone.alive) continue;
    drone.age += dt;
    drone.hitFlash = Math.max(0, drone.hitFlash - dt);
    if (drone.type === DIVER) updateDiver(drone, dt);
    else if (drone.type === WEAVER) events |= updateWeaver(state, drone, dt, random);
    else if (drone.type === CARRIER) events |= updateCarrier(state, drone, dt, random);
    else {
      homeOnCore(drone, drone.speed, drone.type === MINI ? 2.6 : 0.6, dt);
      drone.x += drone.vx * dt;
      drone.y += drone.vy * dt;
    }
    if (drone.type !== CARRIER && Math.hypot(drone.x - CORE.x, drone.y - CORE.y) < CORE.radius + drone.radius) {
      drone.alive = false;
      drone.reachedCore = true;
    }
  }
  return events;
}

/** The two minis a splitter bursts into, flung apart and diving at the core. */
export function splitDrone(state, drone, random) {
  for (const side of [-1, 1]) {
    const mini = makeDrone(MINI, drone.x + side * 12, drone.y, state.wave, random);
    mini.vx = side * mini.speed * 0.9;
    mini.vy = -mini.speed * 0.25;
    state.drones.push(mini);
  }
}
