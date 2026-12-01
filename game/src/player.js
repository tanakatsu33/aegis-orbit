// The ring guardian: movement (keys steer, the mouse pulls the ship to the cursor in the same
// frame), the auto-fire lance, the Shift dash with its invulnerable burst and visible cooldown,
// the spread and shield powers, and what happens when the ship is hit.
import { PLAYER } from './config.js';
import { firePlayerVolley } from './bullets.js';
import { EV_DASH, EV_SHOT } from './events.js';

export function createPlayer() {
  return {
    x: 640,
    y: 600,
    vx: 0,
    vy: 0,
    tilt: 0,
    fireTimer: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: -1,
    invulnerable: 0,
    spread: 0,
    shield: 0,
    alive: true,
  };
}

export function resetPlayer(player) {
  player.x = 640;
  player.y = 600;
  player.vx = 0;
  player.vy = 0;
  player.tilt = 0;
  player.fireTimer = 0;
  player.dashTime = 0;
  player.dashCooldown = 0;
  player.invulnerable = PLAYER.respawnInvulnerable;
  player.spread = 0;
  player.shield = 0;
  player.alive = true;
}

/** True while nothing can hurt the ship: dashing, freshly respawned or behind a shield bubble. */
export function isProtected(player) {
  return player.invulnerable > 0 || player.dashTime > 0;
}

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

/** One fixed step of the ship; returns EV_SHOT and EV_DASH flags. */
export function updatePlayer(state, controls, dt) {
  const player = state.player;
  let events = 0;
  let wantX = controls.moveX;
  let wantY = controls.moveY;

  if (controls.pointer && wantX === 0 && wantY === 0) {
    // Mouse: head straight for the cursor at full speed, arriving without overshoot.
    const dx = controls.pointer.x - player.x;
    const dy = clamp(controls.pointer.y, PLAYER.minY, PLAYER.maxY) - player.y;
    const distance = Math.hypot(dx, dy);
    const reach = PLAYER.speed * dt;
    if (distance > 0.5) {
      const scale = Math.min(1, distance / reach);
      wantX = (dx / distance) * scale;
      wantY = (dy / distance) * scale;
    }
  } else if (wantX !== 0 && wantY !== 0) {
    wantX *= Math.SQRT1_2;
    wantY *= Math.SQRT1_2;
  }

  if (controls.dash && player.dashCooldown === 0) {
    const length = Math.hypot(wantX, wantY);
    player.dashX = length > 0.1 ? wantX / length : 0;
    player.dashY = length > 0.1 ? wantY / length : -1;
    player.dashTime = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.invulnerable = Math.max(player.invulnerable, PLAYER.dashInvulnerable);
    events |= EV_DASH;
  }

  if (player.dashTime > 0) {
    player.vx = player.dashX * PLAYER.dashSpeed;
    player.vy = player.dashY * PLAYER.dashSpeed;
    player.dashTime = Math.max(0, player.dashTime - dt);
  } else {
    player.vx = wantX * PLAYER.speed;
    player.vy = wantY * PLAYER.speed;
  }
  player.x = clamp(player.x + player.vx * dt, 24, 1256);
  player.y = clamp(player.y + player.vy * dt, PLAYER.minY, PLAYER.maxY);
  player.tilt += (clamp(player.vx / PLAYER.speed, -1, 1) * 0.35 - player.tilt) * Math.min(1, dt * 12);

  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.spread = Math.max(0, player.spread - dt);
  player.shield = Math.max(0, player.shield - dt);

  player.fireTimer = Math.max(0, player.fireTimer - dt);
  if (controls.fire && player.fireTimer === 0) {
    firePlayerVolley(state, player);
    player.fireTimer = PLAYER.fireInterval;
    state.effects.muzzle = 0.05;
    events |= EV_SHOT;
  }
  return events;
}
