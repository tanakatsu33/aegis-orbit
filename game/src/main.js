// Boot and the loop. Input is read every frame and turned into one-shot actions (start, restart,
// dash, pause, mute) and held controls; the world advances in fixed 1/60 s steps through the
// state machine in flow.js; the renderer paints what is there and audio plays the step's events.
//
// ?seed=N fixes the run. ?shot=start|play|carrier|over (with &seed=N) stages that scene instead,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createFlow } from './flow.js';
import { ACTION_ANY, ACTION_DASH, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_CLEAR } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { EV_LIFE_LOST, EV_OVER, EV_WAVE_CLEAR } from './events.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const flow = createFlow(world);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, flow);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, flow.screen, { best: scene.best, muted: false, blink: true });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  const audio = createAudio();
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let dashQueued = false;

  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    flow.start();
    accumulator = 0;
    announce('Wave 1. Defend the relay core.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_ANY) audio.unlock();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (flow.screen === SCREEN_TITLE && actions & ACTION_START) begin();
    else if (flow.screen === SCREEN_OVER && actions & (ACTION_RESTART | ACTION_START)) begin();
    // R restarts mid-run too; a click (which also reads as restart) never does.
    else if (actions & ACTION_RESTART && !(actions & ACTION_START) && (flow.screen === SCREEN_PLAY || flow.screen === SCREEN_CLEAR)) begin();
    if (actions & ACTION_PAUSE) flow.togglePause();
    if (actions & ACTION_DASH) dashQueued = true;
  }

  function react(events) {
    audio.playEvents(events);
    if (events & EV_OVER) {
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
      announce(`Game over on wave ${world.state.wave}. Final score ${world.state.score}. Press R or click to restart.`);
    } else if (events & EV_WAVE_CLEAR) announce(`Wave ${world.state.wave} clear.`);
    else if (events & EV_LIFE_LOST) announce(`Ship lost. ${world.state.lives} left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      const controls = input.controls(dashQueued);
      dashQueued = false;
      react(flow.step(STEP, controls));
      accumulator -= STEP;
    }
    renderer.draw(world.state, flow.screen, {
      best,
      muted: audio.isMuted(),
      blink: Math.floor(now / 450) % 2 === 0,
    });
  }

  // Leaving the tab pauses a running game rather than letting drones dive unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (flow.screen === SCREEN_PLAY || flow.screen === SCREEN_CLEAR)) flow.togglePause();
  });

  announce('Aegis Orbit. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
