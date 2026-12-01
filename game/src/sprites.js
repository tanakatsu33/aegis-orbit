// Vector sprites, drawn in code: the ring guardian, the four drone kinds and the carrier, the
// relay core, energy cells and power capsules. Friendly things are neon cyan, threats are magenta
// and orange, loot is warm cream-gold. Each function draws around (0, 0) after one translate.
import { PALETTE } from './config.js';

const TAU = Math.PI * 2;

function glow(context, color, blur) {
  context.shadowColor = color;
  context.shadowBlur = blur;
}

function noGlow(context) {
  context.shadowBlur = 0;
}

/** The ring guardian: an arrowhead hull inside its orbiting ring, engine flame, dash and shield cues. */
export function drawShip(context, player, time, muzzle) {
  context.save();
  context.translate(player.x, player.y);
  const dashing = player.dashTime > 0;
  // Engine flame.
  const flame = 10 + Math.sin(time * 50) * 3 + (dashing ? 14 : 0);
  context.fillStyle = PALETTE.amber;
  context.beginPath();
  context.moveTo(-6, 12);
  context.lineTo(0, 12 + flame);
  context.lineTo(6, 12);
  context.fill();
  context.rotate(player.tilt);
  glow(context, PALETTE.cyan, 16);
  // Hull.
  context.fillStyle = dashing ? PALETTE.white : PALETTE.cyan;
  context.beginPath();
  context.moveTo(0, -22);
  context.lineTo(15, 12);
  context.lineTo(5, 7);
  context.lineTo(0, 14);
  context.lineTo(-5, 7);
  context.lineTo(-15, 12);
  context.closePath();
  context.fill();
  noGlow(context);
  context.fillStyle = PALETTE.space;
  context.beginPath();
  context.moveTo(0, -10);
  context.lineTo(4, 2);
  context.lineTo(-4, 2);
  context.closePath();
  context.fill();
  context.restore();

  // The guardian's orbit ring, tilted in perspective and turning.
  context.save();
  context.translate(player.x, player.y);
  context.strokeStyle = PALETTE.cyan;
  context.globalAlpha = 0.75;
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(0, 0, 26, 9, Math.sin(time * 1.7) * 0.25, 0, TAU);
  context.stroke();
  const orbit = time * 5;
  context.fillStyle = PALETTE.cream;
  context.globalAlpha = 1;
  context.beginPath();
  context.arc(Math.cos(orbit) * 26, Math.sin(orbit) * 9, 2.6, 0, TAU);
  context.fill();

  if (muzzle > 0) {
    glow(context, PALETTE.cream, 20);
    context.fillStyle = PALETTE.cream;
    context.beginPath();
    context.arc(0, -24, 6 + muzzle * 80, 0, TAU);
    context.fill();
    noGlow(context);
  }
  if (player.shield > 0) {
    const fade = player.shield < 2 && Math.floor(time * 8) % 2 === 0 ? 0.25 : 0.9;
    context.globalAlpha = fade;
    context.strokeStyle = PALETTE.cyan;
    context.lineWidth = 3;
    glow(context, PALETTE.cyan, 18);
    context.beginPath();
    context.arc(0, 0, 34, 0, TAU);
    context.stroke();
    context.globalAlpha = fade * 0.18;
    context.fillStyle = PALETTE.cyan;
    context.fill();
    noGlow(context);
  }
  context.restore();
}

function hitTint(drone, color) {
  return drone.hitFlash > 0 ? PALETTE.white : color;
}

/** Diver: an orange dart pointing where it will plunge. */
function drawDiver(context, drone, time) {
  const angle = drone.mode === 'dive' ? Math.atan2(drone.vy, drone.vx) - Math.PI / 2 : 0;
  context.rotate(angle);
  glow(context, PALETTE.orange, 14);
  context.fillStyle = hitTint(drone, PALETTE.orange);
  context.beginPath();
  context.moveTo(0, 20);
  context.lineTo(16, -12);
  context.lineTo(6, -6);
  context.lineTo(0, -16);
  context.lineTo(-6, -6);
  context.lineTo(-16, -12);
  context.closePath();
  context.fill();
  noGlow(context);
  context.fillStyle = drone.mode === 'hold' && Math.floor(time * 12) % 2 === 0 ? PALETTE.white : PALETTE.magenta;
  context.beginPath();
  context.arc(0, 2, 4, 0, TAU);
  context.fill();
}

/** Weaver: a magenta diamond with flapping fins. */
function drawWeaver(context, drone) {
  const flap = Math.sin(drone.age * 10) * 5;
  glow(context, PALETTE.magenta, 14);
  context.fillStyle = hitTint(drone, PALETTE.magenta);
  context.beginPath();
  context.moveTo(0, -16);
  context.lineTo(12, 0);
  context.lineTo(0, 17);
  context.lineTo(-12, 0);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(10, -2);
  context.lineTo(26, -8 + flap);
  context.lineTo(14, 6);
  context.moveTo(-10, -2);
  context.lineTo(-26, -8 + flap);
  context.lineTo(-14, 6);
  context.fill();
  noGlow(context);
  context.fillStyle = PALETTE.cream;
  context.fillRect(-3, -3, 6, 6);
}

/** Splitter: an armoured orange hexagon with a glowing seam where it will break in two. */
function drawSplitter(context, drone) {
  context.rotate(drone.age * 0.8);
  glow(context, PALETTE.orange, 16);
  context.fillStyle = hitTint(drone, PALETTE.orange);
  context.beginPath();
  for (let side = 0; side < 6; side += 1) {
    const angle = (side / 6) * TAU;
    context.lineTo(Math.cos(angle) * 23, Math.sin(angle) * 23);
  }
  context.closePath();
  context.fill();
  noGlow(context);
  context.strokeStyle = PALETTE.magenta;
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(-23, 0);
  context.lineTo(23, 0);
  context.stroke();
  context.fillStyle = PALETTE.space;
  context.beginPath();
  context.arc(0, 0, 8, 0, TAU);
  context.fill();
  context.fillStyle = PALETTE.magenta;
  context.beginPath();
  context.arc(0, 0, 4 + (drone.hp / drone.maxHp) * 3, 0, TAU);
  context.fill();
}

/** Mini: a splitter's fast amber shard. */
function drawMini(context, drone) {
  context.rotate(Math.atan2(drone.vy, drone.vx) - Math.PI / 2);
  glow(context, PALETTE.amber, 10);
  context.fillStyle = hitTint(drone, PALETTE.amber);
  context.beginPath();
  context.moveTo(0, 13);
  context.lineTo(9, -8);
  context.lineTo(-9, -8);
  context.closePath();
  context.fill();
  noGlow(context);
}

/** Carrier: a wide magenta mothership with an orange hangar mouth and blinking turrets. */
function drawCarrier(context, drone, time) {
  glow(context, PALETTE.magenta, 24);
  context.fillStyle = hitTint(drone, '#7a1250');
  context.beginPath();
  context.moveTo(-120, -14);
  context.lineTo(-70, -40);
  context.lineTo(70, -40);
  context.lineTo(120, -14);
  context.lineTo(96, 24);
  context.lineTo(40, 40);
  context.lineTo(-40, 40);
  context.lineTo(-96, 24);
  context.closePath();
  context.fill();
  noGlow(context);
  context.strokeStyle = hitTint(drone, PALETTE.magenta);
  context.lineWidth = 3;
  context.stroke();
  // Hangar mouth.
  context.fillStyle = PALETTE.space;
  context.fillRect(-34, 18, 68, 18);
  context.fillStyle = PALETTE.orange;
  const glowWidth = 60 * (0.6 + 0.4 * Math.sin(time * 6));
  context.fillRect(-glowWidth / 2, 30, glowWidth, 5);
  // Turrets.
  for (const x of [-84, -40, 40, 84]) {
    context.fillStyle = Math.floor(time * 4 + x) % 2 === 0 ? PALETTE.amber : PALETTE.orange;
    context.beginPath();
    context.arc(x, 4, 7, 0, TAU);
    context.fill();
  }
  // Bridge.
  context.fillStyle = PALETTE.magenta;
  context.fillRect(-22, -54, 44, 16);
  context.fillStyle = PALETTE.cream;
  context.fillRect(-14, -49, 28, 4);
}

const DRONE_PAINTERS = { diver: drawDiver, weaver: drawWeaver, splitter: drawSplitter, mini: drawMini, carrier: drawCarrier };

export function drawDrone(context, drone, time) {
  context.save();
  context.translate(drone.x, drone.y);
  DRONE_PAINTERS[drone.type](context, drone, time);
  context.restore();
}

/** The relay core: a pulsing cyan heart inside three hull rings, one ring per remaining hull point. */
export function drawCore(context, core, x, y, radius) {
  const pulse = 0.5 + 0.5 * Math.sin(core.pulse * 3.2);
  const hurt = core.hitFlash > 0;
  context.save();
  context.translate(x, y);
  // Beam of the relay, upward.
  const beam = context.createLinearGradient(0, -260, 0, 0);
  beam.addColorStop(0, 'rgba(63,246,255,0)');
  beam.addColorStop(1, hurt ? 'rgba(255,51,85,0.35)' : 'rgba(63,246,255,0.22)');
  context.fillStyle = beam;
  context.fillRect(-10 - pulse * 4, -260, 20 + pulse * 8, 260);
  for (let ring = 0; ring < 3; ring += 1) {
    const intact = ring < core.hull;
    context.strokeStyle = hurt ? PALETTE.danger : intact ? PALETTE.cyan : 'rgba(255,241,208,0.18)';
    context.lineWidth = intact ? 3 : 1.5;
    context.globalAlpha = intact ? 0.9 - ring * 0.18 : 1;
    context.beginPath();
    context.ellipse(0, 0, radius + 10 + ring * 12, (radius + 10 + ring * 12) * 0.42, 0, Math.PI + 0.05 * ring, TAU - 0.05 * ring);
    context.stroke();
  }
  context.globalAlpha = 1;
  glow(context, hurt ? PALETTE.danger : PALETTE.cyan, 30 + pulse * 20);
  const body = context.createRadialGradient(0, -6, 4, 0, 0, radius);
  body.addColorStop(0, PALETTE.white);
  body.addColorStop(0.35, hurt ? '#ff99aa' : PALETTE.cream);
  body.addColorStop(0.7, hurt ? PALETTE.danger : PALETTE.cyan);
  body.addColorStop(1, hurt ? '#661122' : PALETTE.cyanDeep);
  context.fillStyle = body;
  context.beginPath();
  context.arc(0, 0, radius * (0.9 + pulse * 0.08), Math.PI, TAU);
  context.closePath();
  context.fill();
  noGlow(context);
  // Pedestal.
  context.fillStyle = PALETTE.navy;
  context.fillRect(-radius - 20, 0, radius * 2 + 40, 12);
  context.fillStyle = PALETTE.ring;
  context.fillRect(-radius - 20, 0, radius * 2 + 40, 3);
  context.restore();
}

/** An energy cell: a warm hexagonal crystal that spins as it falls. */
export function drawCell(context, cell, low) {
  context.save();
  context.translate(cell.x, cell.y);
  context.rotate(cell.phase);
  glow(context, PALETTE.cell, low ? 20 : 12);
  context.fillStyle = PALETTE.cell;
  context.beginPath();
  for (let side = 0; side < 6; side += 1) {
    const angle = (side / 6) * TAU;
    context.lineTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
  }
  context.closePath();
  context.fill();
  noGlow(context);
  context.fillStyle = PALETTE.white;
  context.fillRect(-2, -6, 4, 12);
  context.restore();
}

/** A power capsule: a cyan ring with the power's letter. */
export function drawPower(context, power, font) {
  context.save();
  context.translate(power.x, power.y);
  const bob = 1 + Math.sin(power.age * 8) * 0.08;
  context.scale(bob, bob);
  glow(context, PALETTE.cyan, 16);
  context.strokeStyle = PALETTE.cyan;
  context.lineWidth = 3;
  context.fillStyle = 'rgba(5,8,23,0.85)';
  context.beginPath();
  context.arc(0, 0, 15, 0, TAU);
  context.fill();
  context.stroke();
  noGlow(context);
  context.fillStyle = PALETTE.cream;
  context.font = `bold 16px ${font}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(power.kind === 'spread' ? 'S' : 'O', 0, 1);
  context.restore();
}

/** A small ship silhouette for the lives counter. */
export function drawLifeIcon(context, x, y, scale, color) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -12);
  context.lineTo(9, 8);
  context.lineTo(0, 4);
  context.lineTo(-9, 8);
  context.closePath();
  context.fill();
  context.restore();
}
