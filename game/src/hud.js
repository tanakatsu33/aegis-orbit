// The heads-up display: lives as ship icons and the core's hull top left, the score top centre
// with the high score and combo under it, the wave and credits top right, the carrier's health,
// the dash and power meters along the bottom, and the wave banner.
import { COMBO, CORE, CREDITS, FIELD, PALETTE, PLAYER, POWER } from './config.js';
import { bar, padded, text } from './paint.js';
import { drawLifeIcon } from './sprites.js';
import { CARRIER } from './drones.js';

export function drawHud(context, state, best, muted) {
  // A dark strip behind the top line so the numbers never fight with the action.
  const strip = context.createLinearGradient(0, 0, 0, 96);
  strip.addColorStop(0, 'rgba(5,8,23,0.85)');
  strip.addColorStop(1, 'rgba(5,8,23,0)');
  context.fillStyle = strip;
  context.fillRect(0, 0, FIELD.width, 96);

  // Lives, top left.
  text(context, 'LIVES', 28, 16, 14, PALETTE.creamDim);
  const shown = Math.max(state.lives, 3);
  for (let life = 0; life < shown; life += 1) {
    drawLifeIcon(context, 40 + life * 30, 50, 1.15, life < state.lives ? PALETTE.cyan : 'rgba(255,241,208,0.16)');
  }
  // Core hull, under the lives.
  text(context, 'CORE', 28, 70, 14, PALETTE.creamDim);
  const critical = state.core.hull === 1;
  const blinkOn = Math.floor(state.time * 4) % 2 === 0;
  for (let hull = 0; hull < CORE.hull; hull += 1) {
    context.fillStyle = hull < state.core.hull ? (critical ? PALETTE.danger : PALETTE.cyan) : 'rgba(255,241,208,0.16)';
    context.fillRect(76 + hull * 22, 72, 16, 10);
  }
  // One more breach costs a ship: say so where the eye already is, beside the core itself.
  if (critical && blinkOn && !state.over) {
    text(context, 'CORE CRITICAL', 148, 70, 14, PALETTE.danger, { outline: 4 });
    text(context, '! ONE MORE BREACH COSTS A SHIP !', CORE.x, CORE.y - 112, 16, PALETTE.danger, { align: 'center', outline: 4 });
  }

  // Score, top centre.
  text(context, 'SCORE', FIELD.width / 2, 10, 14, PALETTE.creamDim, { align: 'center' });
  text(context, padded(state.score, 7), FIELD.width / 2, 26, 38, PALETTE.cream, { align: 'center', mono: true, outline: 5 });
  text(context, `HI ${padded(Math.max(best, state.score), 7)}`, FIELD.width / 2, 68, 14, PALETTE.creamDim, { align: 'center', mono: true });

  // Combo, under the score.
  const combo = state.combo;
  if (combo.multiplier > 1) {
    text(context, `x${combo.multiplier} COMBO`, FIELD.width / 2, 88, 24, PALETTE.amber, { align: 'center', outline: 5 });
    bar(context, FIELD.width / 2 - 70, 116, 140, 5, combo.timer / COMBO.window, PALETTE.amber);
  }
  // How far the chain is from the next multiplier step, as pips beside the combo.
  if (combo.chain > 0 && combo.multiplier < COMBO.max) {
    const into = combo.chain % COMBO.killsPerStep;
    for (let pip = 0; pip < COMBO.killsPerStep; pip += 1) {
      context.fillStyle = pip < into ? PALETTE.amber : 'rgba(255,194,61,0.25)';
      context.fillRect(FIELD.width / 2 + 92 + pip * 12, 98, 8, 8);
    }
  }

  // Wave and credits, top right.
  text(context, 'WAVE', FIELD.width - 28, 10, 14, PALETTE.creamDim, { align: 'right' });
  text(context, padded(state.wave, 2), FIELD.width - 28, 24, 38, PALETTE.cyan, { align: 'right', mono: true, outline: 5 });
  text(context, `CREDITS ${padded(state.credits, 2)}/${CREDITS.perLife}`, FIELD.width - 28, 70, 14, PALETTE.cell, { align: 'right', mono: true });

  // The carrier's hull, a wide magenta bar under the top line.
  for (const drone of state.drones) {
    if (drone.type !== CARRIER || !drone.alive) continue;
    text(context, 'CARRIER', 360, 132, 14, PALETTE.magenta, { outline: 4 });
    bar(context, 440, 134, 480, 10, drone.hp / drone.maxHp, PALETTE.magenta);
    break;
  }

  // Dash, bottom left.
  const player = state.player;
  const ready = player.dashCooldown === 0;
  text(context, ready ? 'DASH READY' : 'DASH', 28, FIELD.height - 40, 14, ready ? PALETTE.cyan : PALETTE.creamDim);
  bar(context, 28, FIELD.height - 20, 130, 6, 1 - player.dashCooldown / PLAYER.dashCooldown, ready ? PALETTE.cyan : PALETTE.creamDim);

  // Powers, bottom right.
  let row = 0;
  if (player.spread > 0) {
    text(context, 'SPREAD', FIELD.width - 168, FIELD.height - 40 - row * 30, 14, PALETTE.cyan);
    bar(context, FIELD.width - 168, FIELD.height - 20 - row * 30, 130, 6, player.spread / POWER.spreadTime, PALETTE.cyan);
    row += 1;
  }
  if (player.shield > 0) {
    text(context, 'SHIELD', FIELD.width - 168, FIELD.height - 40 - row * 30, 14, PALETTE.cyan);
    bar(context, FIELD.width - 168, FIELD.height - 20 - row * 30, 130, 6, player.shield / POWER.shieldTime, PALETTE.cyan);
  }
  if (muted) text(context, 'MUTED (M)', FIELD.width / 2, FIELD.height - 22, 12, PALETTE.creamDim, { align: 'center' });
}

/** The wave banner: a band across the upper field naming the wave and the threat it brings. */
export function drawBanner(context, banner) {
  if (banner.time <= 0) return;
  const fadeIn = Math.min(1, (2.4 - banner.time) * 6);
  const fadeOut = Math.min(1, banner.time * 2.5);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  context.save();
  context.globalAlpha = alpha;
  // Below the divers' hover lane (y 110-260), so the banner never hides an incoming threat.
  const y = 300;
  const band = context.createLinearGradient(0, 0, FIELD.width, 0);
  band.addColorStop(0, 'rgba(8,13,38,0)');
  band.addColorStop(0.5, 'rgba(8,13,38,0.82)');
  band.addColorStop(1, 'rgba(8,13,38,0)');
  context.fillStyle = band;
  context.fillRect(0, y, FIELD.width, 104);
  context.fillStyle = PALETTE.cyan;
  context.fillRect(FIELD.width / 2 - 220, y, 440, 2);
  context.fillRect(FIELD.width / 2 - 220, y + 102, 440, 2);
  text(context, banner.title, FIELD.width / 2, y + 12, 50, PALETTE.cream, { align: 'center', outline: 6 });
  text(context, banner.subtitle, FIELD.width / 2, y + 68, 22, PALETTE.magenta, { align: 'center', outline: 4 });
  context.restore();
}
