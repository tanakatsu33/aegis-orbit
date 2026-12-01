// Every projectile: the guardian's laser bolts (a single lance, or a three-way fan with the
// spread power) and the threats' plasma orbs. Bullets only fly and expire here; what they hit
// is settled by the world's collision pass.
import { ENEMY_SHOT, FIELD, PLAYER } from './config.js';

const SPREAD_ANGLES = [-0.2, 0, 0.2];
const MARGIN = 40;

/** One volley from the ship's nose: one bolt, or three with the spread shot. */
export function firePlayerVolley(state, player) {
  const angles = player.spread > 0 ? SPREAD_ANGLES : SPREAD_ANGLES.slice(1, 2);
  for (let index = 0; index < angles.length; index += 1) {
    const angle = angles[index];
    state.bullets.push({
      x: player.x + Math.sin(angle) * 10,
      y: player.y - 18,
      vx: Math.sin(angle) * PLAYER.bulletSpeed,
      vy: -Math.cos(angle) * PLAYER.bulletSpeed,
      radius: 4,
      alive: true,
    });
  }
}

/** A plasma orb from (x, y) toward (tx, ty), turned by `offset` radians. */
export function fireEnemyShot(state, x, y, tx, ty, offset = 0, speedScale = 1) {
  const angle = Math.atan2(ty - y, tx - x) + offset;
  const speed = ENEMY_SHOT.speed * speedScale;
  state.shots.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: ENEMY_SHOT.radius, alive: true, age: 0 });
}

function advance(list, dt) {
  let kept = 0;
  for (let index = 0; index < list.length; index += 1) {
    const bullet = list[index];
    if (!bullet.alive) continue;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.age !== undefined) bullet.age += dt;
    if (bullet.x < -MARGIN || bullet.x > FIELD.width + MARGIN || bullet.y < -MARGIN || bullet.y > FIELD.height + MARGIN) continue;
    list[kept] = bullet;
    kept += 1;
  }
  list.length = kept;
}

export function updateBullets(state, dt) {
  advance(state.bullets, dt);
  advance(state.shots, dt);
}
