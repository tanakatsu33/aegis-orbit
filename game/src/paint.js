// Small canvas helpers shared by the HUD and the screens: text with an optional dark outline
// (so numbers stay readable over explosions), framed panels and meter bars.
import { FONT, MONO, PALETTE } from './config.js';

const fonts = new Map();

function fontFor(size, weight, mono) {
  const key = `${size}|${weight}|${mono}`;
  let font = fonts.get(key);
  if (font === undefined) {
    font = `${weight} ${size}px ${mono ? MONO : FONT}`;
    fonts.set(key, font);
  }
  return font;
}

/** Draw `value` at (x, y). Options: align, weight, mono, outline (a dark rim), baseline. */
export function text(context, value, x, y, size, color, options = {}) {
  context.font = fontFor(size, options.weight ?? 'bold', options.mono ?? false);
  context.textAlign = options.align ?? 'left';
  context.textBaseline = options.baseline ?? 'top';
  if (options.outline) {
    context.lineJoin = 'round';
    context.lineWidth = options.outline;
    context.strokeStyle = 'rgba(5,8,23,0.9)';
    context.strokeText(value, x, y);
  }
  context.fillStyle = color;
  context.fillText(value, x, y);
}

/** A zero-padded score, the way an arcade cabinet shows it. */
export function padded(value, digits) {
  return String(Math.max(0, Math.floor(value))).padStart(digits, '0');
}

/** A translucent navy panel with a neon edge and clipped corners. */
export function panel(context, x, y, width, height, edge = PALETTE.cyan) {
  const cut = 18;
  context.beginPath();
  context.moveTo(x + cut, y);
  context.lineTo(x + width, y);
  context.lineTo(x + width, y + height - cut);
  context.lineTo(x + width - cut, y + height);
  context.lineTo(x, y + height);
  context.lineTo(x, y + cut);
  context.closePath();
  context.fillStyle = 'rgba(8,13,38,0.88)';
  context.fill();
  context.strokeStyle = edge;
  context.lineWidth = 2;
  context.stroke();
}

/** A horizontal meter: `fraction` of it filled with `color` over a dim track. */
export function bar(context, x, y, width, height, fraction, color, track = 'rgba(255,241,208,0.14)') {
  context.fillStyle = track;
  context.fillRect(x, y, width, height);
  context.fillStyle = color;
  context.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), height);
}
