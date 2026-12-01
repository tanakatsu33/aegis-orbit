// The scene painter: the world's state and the current screen in, pixels out. It scales the
// 1280x720 field to the window, then paints back to front: deep-space gradient, parallax stars,
// the relay's great ring, the core, loot, drones, bolts, the ship, sparks and floating score,
// then the HUD and whichever overlay the screen calls for. Screen shake and flashes go on top.
import { CORE, FIELD, PALETTE, FONT } from './config.js';
import { STAR_LAYERS } from './world.js';
import { drawCell, drawCore, drawDrone, drawPower, drawShip } from './sprites.js';
import { drawBanner, drawHud } from './hud.js';
import { drawGameOver, drawPaused, drawTitle, drawWaveClear } from './screens.js';
import { text } from './paint.js';
import { CELL } from './config.js';
import { diveWarning, nearestThreat } from './drones.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CLEAR = 'clear';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  let backdrop = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.ratio = ratio;
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
    backdrop = context.createLinearGradient(0, 0, 0, FIELD.height);
    backdrop.addColorStop(0, PALETTE.space);
    backdrop.addColorStop(0.65, PALETTE.spaceHigh);
    backdrop.addColorStop(1, '#16204f');
  }

  /** A window position (CSS pixels) as a point in the 1280x720 field. */
  function toField(clientX, clientY) {
    return { x: (clientX * view.ratio - view.x) / view.scale, y: (clientY * view.ratio - view.y) / view.scale };
  }

  function drawStars(state) {
    const shift = (state.player.x - FIELD.width / 2);
    for (const star of state.stars) {
      const layer = STAR_LAYERS[star.layer];
      const y = (star.y + state.time * layer.speed) % FIELD.height;
      let x = (star.x - shift * layer.drift) % FIELD.width;
      if (x < 0) x += FIELD.width;
      const twinkle = 0.65 + 0.35 * Math.sin(state.time * 3 + star.twinkle);
      context.globalAlpha = layer.alpha * twinkle;
      context.fillStyle = star.layer === 2 ? PALETTE.cream : '#9fb4ff';
      context.fillRect(x, y, layer.size, layer.size);
    }
    context.globalAlpha = 1;
  }

  /** The relay's great orbital ring: two faint arcs that frame the defence zone around the core. */
  function drawRelayRing(state) {
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 2;
    for (let ring = 0; ring < 2; ring += 1) {
      context.globalAlpha = 0.55 - ring * 0.2;
      context.beginPath();
      context.ellipse(CORE.x, CORE.y + 40, 520 + ring * 150, 150 + ring * 60, 0, Math.PI, Math.PI * 2);
      context.stroke();
    }
    // Lights that run along the inner ring.
    context.fillStyle = PALETTE.cyan;
    for (let light = 0; light < 7; light += 1) {
      const angle = Math.PI + ((state.time * 0.15 + light / 7) % 1) * Math.PI;
      context.globalAlpha = 0.7;
      context.fillRect(CORE.x + Math.cos(angle) * 520 - 2, CORE.y + 40 + Math.sin(angle) * 150 - 2, 4, 4);
    }
    context.globalAlpha = 1;
    // The low-catch zone edge: cells caught below it score double.
    context.strokeStyle = 'rgba(255,226,122,0.16)';
    context.setLineDash([6, 10]);
    context.beginPath();
    context.moveTo(0, CELL.lowZoneY);
    context.lineTo(FIELD.width, CELL.lowZoneY);
    context.stroke();
    context.setLineDash([]);
  }

  /** Each hovering diver's dashed aim line to the core, brightening as its plunge comes due. */
  function drawDiveTells(state) {
    context.setLineDash([10, 8]);
    context.lineWidth = 2;
    for (const drone of state.drones) {
      const warning = drone.alive ? diveWarning(drone) : 0;
      if (warning === 0) continue;
      context.globalAlpha = 0.15 + warning * 0.6;
      context.strokeStyle = PALETTE.orange;
      context.beginPath();
      context.moveTo(drone.x, drone.y + 18);
      context.lineTo(CORE.x, CORE.y - CORE.radius);
      context.stroke();
    }
    context.setLineDash([]);
    context.globalAlpha = 1;
  }

  /** Red corner brackets around the drone nearest the core, so the eye finds it first. */
  function drawThreatMark(state) {
    const drone = nearestThreat(state.drones);
    if (drone === null) return;
    const size = drone.radius + 10 + Math.sin(state.time * 12) * 2;
    const arm = 9;
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 3;
    context.beginPath();
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = drone.x + sx * size;
        const cy = drone.y + sy * size;
        context.moveTo(cx - sx * arm, cy);
        context.lineTo(cx, cy);
        context.lineTo(cx, cy - sy * arm);
      }
    }
    context.stroke();
  }

  function drawBolts(state) {
    context.fillStyle = PALETTE.cream;
    context.shadowColor = PALETTE.cyan;
    context.shadowBlur = 10;
    for (const bullet of state.bullets) {
      context.save();
      context.translate(bullet.x, bullet.y);
      context.rotate(Math.atan2(bullet.vy, bullet.vx) + Math.PI / 2);
      context.fillRect(-2, -10, 4, 20);
      context.restore();
    }
    context.shadowColor = PALETTE.magenta;
    for (const shot of state.shots) {
      context.fillStyle = PALETTE.magenta;
      context.beginPath();
      context.arc(shot.x, shot.y, shot.radius + 1.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.white;
      context.beginPath();
      context.arc(shot.x, shot.y, shot.radius * 0.45, 0, Math.PI * 2);
      context.fill();
    }
    context.shadowBlur = 0;
  }

  function drawSparks(effects) {
    context.globalCompositeOperation = 'lighter';
    for (const particle of effects.particles) {
      context.globalAlpha = Math.min(1, particle.life / particle.max + 0.2);
      context.fillStyle = particle.color;
      context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
    }
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    for (const floater of effects.floaters) {
      context.globalAlpha = Math.min(1, floater.life / floater.max * 1.6);
      text(context, floater.text, floater.x, floater.y, floater.size, floater.color, { align: 'center', outline: 4 });
    }
    context.globalAlpha = 1;
  }

  function drawField(state, screen) {
    context.fillStyle = backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(state);
    drawRelayRing(state);
    drawCore(context, state.core, CORE.x, CORE.y, CORE.radius);
    for (const cell of state.cells) drawCell(context, cell, cell.y >= CELL.lowZoneY);
    for (const power of state.powers) drawPower(context, power, FONT);
    if (screen !== SCREEN_TITLE) drawDiveTells(state);
    for (const drone of state.drones) if (drone.alive) drawDrone(context, drone, state.time);
    if (screen === SCREEN_PLAY || screen === SCREEN_CLEAR) drawThreatMark(state);
    drawBolts(state);
    const player = state.player;
    const blink = player.invulnerable > 0 && player.dashTime === 0 && Math.floor(state.time * 14) % 2 === 0;
    if (screen !== SCREEN_TITLE && screen !== SCREEN_OVER && !blink) drawShip(context, player, state.time, state.effects.muzzle);
    drawSparks(state.effects);
  }

  /**
   * Paint one frame. `options`: best (high score), muted, and blink (the prompts' blink phase;
   * a staged screenshot passes true so its prompts are lit).
   */
  function draw(state, screen, options) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const effects = state.effects;
    let shakeX = 0;
    let shakeY = 0;
    if (effects.shake > 0) {
      const power = effects.shakePower * Math.min(1, effects.shake * 3);
      shakeX = Math.sin(state.time * 91) * power;
      shakeY = Math.cos(state.time * 77) * power;
    }
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    context.save();
    context.beginPath();
    context.rect(0, 0, FIELD.width, FIELD.height);
    context.clip();
    drawField(state, screen);
    if (screen !== SCREEN_TITLE) drawBanner(context, state.banner);
    drawHud(context, state, options.best, options.muted);
    if (screen === SCREEN_TITLE) drawTitle(context, state.time, options.best, options.blink);
    else if (screen === SCREEN_CLEAR) drawWaveClear(context, state);
    else if (screen === SCREEN_PAUSED) drawPaused(context);
    else if (screen === SCREEN_OVER) drawGameOver(context, state, options.best, options.blink);
    if (effects.flash > 0) {
      context.globalAlpha = Math.min(0.45, effects.flash * 1.6);
      context.fillStyle = effects.flashColor;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.globalAlpha = 1;
    }
    context.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
