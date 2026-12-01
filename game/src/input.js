// Keyboard and mouse. Held keys give a movement vector, fire and the pointer position; one-shot
// presses (start, restart, dash, pause, mute) are queued as bit flags the loop takes once a frame,
// so a press between two frames is never lost or counted twice. The pointer is mapped into the
// 1280x720 field through the renderer's view, so the ship follows the cursor exactly.

export const ACTION_START = 1;
export const ACTION_RESTART = 2;
export const ACTION_DASH = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_ANY = 32;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const FIRE = new Set(['Space']);
const DASH = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas, toField) {
  const held = { up: false, down: false, left: false, right: false, fire: false, mouseFire: false };
  const pointer = { x: 0, y: 0, active: false };
  let actions = 0;

  function setHeld(code, value) {
    if (UP.has(code)) held.up = value;
    else if (DOWN.has(code)) held.down = value;
    else if (LEFT.has(code)) held.left = value;
    else if (RIGHT.has(code)) held.right = value;
    else if (FIRE.has(code)) held.fire = value;
    else return false;
    return true;
  }

  window.addEventListener('keydown', (event) => {
    let used = setHeld(event.code, true);
    if (used && event.code !== 'Space') pointer.active = false;
    if (!event.repeat) {
      actions |= ACTION_ANY;
      if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_START;
      if (event.code === 'KeyR') actions |= ACTION_RESTART;
      if (DASH.has(event.code)) actions |= ACTION_DASH;
      if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
      if (event.code === 'KeyM') actions |= ACTION_MUTE;
    }
    if (used || DASH.has(event.code) || event.code === 'Enter') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (setHeld(event.code, false)) event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = held.fire = held.mouseFire = false;
  });

  function track(event) {
    const point = toField(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
  }
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerdown', (event) => {
    track(event);
    held.mouseFire = true;
    actions |= ACTION_START | ACTION_RESTART | ACTION_ANY;
    canvas.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener('pointerup', () => {
    held.mouseFire = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** What the ship is told this step: a key vector, an optional pointer target, fire. */
    controls(dash) {
      return {
        moveX: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        moveY: (held.down ? 1 : 0) - (held.up ? 1 : 0),
        pointer: pointer.active ? pointer : null,
        fire: held.fire || held.mouseFire,
        dash,
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
