// The full-screen overlays: the title card with its threat guide and insert-coin prompt, the
// wave-clear tally, the pause card and the game-over card with the final score and wave reached.
import { CELL, CREDITS, FIELD, PALETTE } from './config.js';
import { padded, panel, text } from './paint.js';
import { drawCell, drawDrone } from './sprites.js';

const GUIDE = [
  { type: 'diver', name: 'DIVER', note: 'hovers, then plunges at the core', points: 100 },
  { type: 'weaver', name: 'WEAVER', note: 'snakes down, fires at you', points: 150 },
  { type: 'splitter', name: 'SPLITTER', note: 'bursts into two shards', points: 250 },
];

function guideDrone(type, x, y) {
  return { type, x, y, vx: 0, vy: 1, age: 0.4, mode: 'enter', hitFlash: 0, hp: 4, maxHp: 4 };
}

function logo(context, y, time) {
  context.save();
  context.translate(FIELD.width / 2, y);
  context.strokeStyle = PALETTE.cyan;
  context.lineWidth = 3;
  context.shadowColor = PALETTE.cyan;
  context.shadowBlur = 18;
  context.beginPath();
  context.ellipse(0, 6, 330, 58, -0.06, 0, Math.PI * 2);
  context.stroke();
  context.shadowBlur = 0;
  context.fillStyle = PALETTE.cream;
  const orbit = time * 1.4;
  context.beginPath();
  context.arc(Math.cos(orbit) * 330, 6 + Math.sin(orbit) * 58, 6, 0, Math.PI * 2);
  context.fill();
  context.restore();
  text(context, 'AEGIS ORBIT', FIELD.width / 2, y - 40, 84, PALETTE.cream, { align: 'center', outline: 10, weight: '900' });
  text(context, 'LAST RING OF THE RELAY', FIELD.width / 2, y + 48, 22, PALETTE.cyan, { align: 'center', outline: 4 });
}

/** The title card. `blinkOn` shows the insert-coin prompt (it blinks in play, stays lit in a still). */
export function drawTitle(context, time, best, blinkOn) {
  logo(context, 210, time);
  const top = 312;
  panel(context, 300, top, 680, 238, PALETTE.ring);
  text(context, 'THREATS', 330, top + 16, 15, PALETTE.creamDim);
  for (let index = 0; index < GUIDE.length; index += 1) {
    const entry = GUIDE[index];
    const y = top + 62 + index * 50;
    drawDrone(context, guideDrone(entry.type, 356, y), time);
    text(context, entry.name, 396, y - 11, 20, entry.type === 'weaver' ? PALETTE.magenta : PALETTE.orange);
    text(context, entry.note, 520, y - 8, 16, PALETTE.cream, { weight: 'normal' });
    text(context, `${entry.points} PTS`, 950, y - 9, 18, PALETTE.cream, { align: 'right', mono: true });
  }
  drawCell(context, { x: 356, y: top + 212, phase: time * 2 }, false);
  text(context, `ENERGY CELL  ${CELL.points} · x${CELL.lowBonus} caught low · ${CREDITS.perLife} = 1UP`, 396, top + 202, 16, PALETTE.cell);
  text(context, 'MOVE  mouse / arrows / WASD     FIRE  space / hold mouse     DASH  shift     MUTE  M', FIELD.width / 2, 572, 15, PALETTE.creamDim, { align: 'center' });
  if (blinkOn) text(context, 'INSERT COIN  ·  PRESS SPACE OR CLICK', FIELD.width / 2, 604, 30, PALETTE.amber, { align: 'center', outline: 6 });
}

/** The wave-clear tally shown between waves. */
export function drawWaveClear(context, state) {
  text(context, `WAVE ${state.wave} CLEAR`, FIELD.width / 2, 236, 56, PALETTE.cyan, { align: 'center', outline: 8 });
  text(context, `HULL BONUS  +${state.clearBonus ?? 0}`, FIELD.width / 2, 306, 26, PALETTE.cream, { align: 'center', outline: 5, mono: true });
  if (state.perfect) text(context, 'PERFECT DEFENCE', FIELD.width / 2, 346, 24, PALETTE.amber, { align: 'center', outline: 5 });
}

export function drawPaused(context) {
  panel(context, 440, 280, 400, 150);
  text(context, 'PAUSED', FIELD.width / 2, 306, 48, PALETTE.cream, { align: 'center' });
  text(context, 'P to resume', FIELD.width / 2, 372, 20, PALETTE.creamDim, { align: 'center' });
}

/** The game-over card: final score, the wave the relay fell on, the best score and the run's stats. */
export function drawGameOver(context, state, best, blinkOn) {
  context.fillStyle = 'rgba(5,8,23,0.55)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(context, 340, 150, 600, 440, PALETTE.magenta);
  text(context, 'GAME OVER', FIELD.width / 2, 176, 64, PALETTE.magenta, { align: 'center', outline: 8, weight: '900' });
  text(context, `THE RELAY FELL ON WAVE ${state.wave}`, FIELD.width / 2, 252, 20, PALETTE.cream, { align: 'center' });
  text(context, 'FINAL SCORE', FIELD.width / 2, 294, 16, PALETTE.creamDim, { align: 'center' });
  text(context, padded(state.score, 7), FIELD.width / 2, 314, 60, PALETTE.cream, { align: 'center', mono: true, outline: 6 });
  const newBest = state.score > 0 && state.score >= best;
  text(context, newBest ? 'NEW HIGH SCORE!' : `BEST ${padded(best, 7)}`, FIELD.width / 2, 384, 20, newBest ? PALETTE.amber : PALETTE.creamDim, { align: 'center', mono: !newBest });
  const stats = [
    ['WAVE REACHED', String(state.wave)],
    ['DRONES DOWN', String(state.stats.kills)],
    ['CELLS CAUGHT', `${state.stats.cells} (${state.stats.lowCatches} low)`],
    ['BEST COMBO', `x${state.combo.best}`],
  ];
  for (let index = 0; index < stats.length; index += 1) {
    const y = 424 + index * 28;
    text(context, stats[index][0], 420, y, 17, PALETTE.creamDim);
    text(context, stats[index][1], 860, y, 17, PALETTE.cream, { align: 'right', mono: true });
  }
  if (blinkOn) text(context, 'PRESS R OR CLICK TO RESTART', FIELD.width / 2, 546, 22, PALETTE.amber, { align: 'center' });
}
