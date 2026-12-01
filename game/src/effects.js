// Juice that has no rules of its own: explosion sparks, muzzle flashes, floating score text,
// screen shake and full-screen flashes. All of it lives in the world state and draws its
// randomness from the world's seeded stream, so a staged screenshot repeats spark for spark.
import { between } from './random.js';

const MAX_PARTICLES = 420;
const MAX_FLOATERS = 24;

export function createEffects() {
  return { particles: [], floaters: [], shake: 0, shakePower: 0, flash: 0, flashColor: '#ffffff', muzzle: 0 };
}

export function clearEffects(effects) {
  effects.particles.length = 0;
  effects.floaters.length = 0;
  effects.shake = 0;
  effects.flash = 0;
  effects.muzzle = 0;
}

/** A ring of sparks and a few slow embers: `count` scales with the size of what blew up. */
export function explode(effects, random, x, y, color, count, power = 1) {
  for (let index = 0; index < count && effects.particles.length < MAX_PARTICLES; index += 1) {
    const angle = random() * Math.PI * 2;
    const speed = between(random, 60, 380) * power;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: between(random, 0.35, 0.9),
      max: 0.9,
      size: between(random, 1.5, 4.2) * Math.min(2, power),
      color: index % 4 === 0 ? '#fff1d0' : color,
      drag: 2.6,
    });
  }
}

/** A short spray of sparks thrown in one direction (bullet impacts, pickups). */
export function spray(effects, random, x, y, angle, spread, color, count) {
  for (let index = 0; index < count && effects.particles.length < MAX_PARTICLES; index += 1) {
    const direction = angle + between(random, -spread, spread);
    const speed = between(random, 90, 260);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed,
      life: between(random, 0.15, 0.4),
      max: 0.4,
      size: between(random, 1.2, 2.6),
      color,
      drag: 4,
    });
  }
}

/** Score text that drifts up and fades: what a kill or a catch was worth, where it happened. */
export function floatText(effects, x, y, text, color, size = 20) {
  if (effects.floaters.length >= MAX_FLOATERS) effects.floaters.shift();
  // Stack above any fresh text in the same spot instead of printing over it.
  for (const other of effects.floaters) {
    if (other.life > 0.6 && Math.abs(other.x - x) < 120 && Math.abs(other.y - y) < 26) y = other.y - 28;
  }
  effects.floaters.push({ x, y, text, color, size, life: 1.1, max: 1.1 });
}

export function shake(effects, seconds, power) {
  effects.shake = Math.max(effects.shake, seconds);
  effects.shakePower = Math.max(effects.shake > 0 ? effects.shakePower : 0, power);
}

export function flash(effects, seconds, color) {
  effects.flash = seconds;
  effects.flashColor = color;
}

export function updateEffects(effects, dt) {
  const particles = effects.particles;
  let kept = 0;
  for (let index = 0; index < particles.length; index += 1) {
    const particle = particles[index];
    particle.life -= dt;
    if (particle.life <= 0) continue;
    const slow = Math.max(0, 1 - particle.drag * dt);
    particle.vx *= slow;
    particle.vy *= slow;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particles[kept] = particle;
    kept += 1;
  }
  particles.length = kept;

  const floaters = effects.floaters;
  kept = 0;
  for (let index = 0; index < floaters.length; index += 1) {
    const floater = floaters[index];
    floater.life -= dt;
    if (floater.life <= 0) continue;
    floater.y -= 46 * dt;
    floaters[kept] = floater;
    kept += 1;
  }
  floaters.length = kept;

  effects.shake = Math.max(0, effects.shake - dt);
  if (effects.shake === 0) effects.shakePower = 0;
  effects.flash = Math.max(0, effects.flash - dt);
  effects.muzzle = Math.max(0, effects.muzzle - dt);
}
