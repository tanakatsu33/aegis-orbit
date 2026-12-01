// Every sound is synthesised with WebAudio at the moment it plays: a laser chirp, noise-burst
// explosions, a pickup arpeggio, a two-tone core alarm and a wave-clear jingle. Nothing loads.
// The context starts on the first key or click (browsers require a gesture); M mutes.
import {
  EV_BIG_KILL, EV_CARRIER, EV_CORE_HIT, EV_DASH, EV_ENEMY_SHOT, EV_KILL, EV_ONE_UP, EV_OVER,
  EV_PICKUP, EV_PLAYER_HIT, EV_POWER, EV_SHIELD_BREAK, EV_SHOT, EV_WAVE_CLEAR,
} from './events.js';

export function createAudio() {
  let context = null;
  let master = null;
  let noise = null;
  let muted = false;
  let lastLaser = 0;

  function unlock() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.32;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 7;
    for (let index = 0; index < samples.length; index += 1) {
      seed = (seed * 16807) % 2147483647;
      samples[index] = (seed / 2147483647) * 2 - 1;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master !== null) master.gain.setTargetAtTime(muted ? 0 : 0.32, context.currentTime, 0.02);
    return muted;
  }

  /** One oscillator note: wave type, start and end pitch, length, loudness, delay. */
  function tone(type, from, to, length, volume, delay = 0) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** A filtered noise burst: explosions and impacts. */
  function burst(length, volume, cutoff) {
    const start = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    filter.frequency.exponentialRampToValueAtTime(80, start + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(start, Math.random() * 0.5);
    source.stop(start + length);
  }

  const sounds = {
    laser() {
      if (context.currentTime - lastLaser < 0.05) return;
      lastLaser = context.currentTime;
      tone('square', 1500, 420, 0.07, 0.05);
    },
    explosion: () => {
      burst(0.35, 0.5, 2200);
      tone('triangle', 180, 50, 0.25, 0.25);
    },
    bigExplosion: () => {
      burst(1.2, 0.8, 3000);
      tone('sawtooth', 120, 30, 1.0, 0.3);
    },
    pickup: () => {
      tone('sine', 880, 880, 0.06, 0.18);
      tone('sine', 1320, 1320, 0.08, 0.18, 0.05);
    },
    power: () => {
      for (let index = 0; index < 4; index += 1) tone('square', 440 * 2 ** (index / 4), 440 * 2 ** (index / 4), 0.07, 0.09, index * 0.05);
    },
    alarm: () => {
      for (let index = 0; index < 3; index += 1) {
        tone('sawtooth', 660, 640, 0.12, 0.13, index * 0.26);
        tone('sawtooth', 440, 430, 0.12, 0.13, index * 0.26 + 0.13);
      }
    },
    hurt: () => {
      burst(0.6, 0.6, 1200);
      tone('sawtooth', 300, 60, 0.5, 0.25);
    },
    jingle: () => {
      const notes = [523, 659, 784, 1047, 784, 1047, 1319];
      notes.forEach((note, index) => tone('triangle', note, note, 0.16, 0.16, index * 0.09));
    },
    oneUp: () => [784, 988, 1175, 1568].forEach((note, index) => tone('square', note, note, 0.1, 0.1, index * 0.07)),
    dash: () => tone('sine', 300, 1200, 0.14, 0.12),
    shieldBreak: () => tone('triangle', 1200, 200, 0.3, 0.2),
    enemyShot: () => tone('sine', 520, 260, 0.1, 0.05),
    carrier: () => {
      tone('sawtooth', 70, 60, 1.2, 0.2);
      tone('sawtooth', 105, 90, 1.2, 0.12);
    },
    gameOver: () => [392, 330, 262, 196].forEach((note, index) => tone('triangle', note, note * 0.98, 0.3, 0.2, index * 0.22)),
  };

  /** Play what a step's event flags call for. */
  function playEvents(events) {
    if (context === null || muted || events === 0) return;
    if (events & EV_SHOT) sounds.laser();
    if (events & EV_BIG_KILL) sounds.bigExplosion();
    else if (events & EV_KILL) sounds.explosion();
    if (events & EV_PICKUP) sounds.pickup();
    if (events & EV_POWER) sounds.power();
    if (events & EV_CORE_HIT) sounds.alarm();
    if (events & EV_PLAYER_HIT) sounds.hurt();
    if (events & EV_WAVE_CLEAR) sounds.jingle();
    if (events & EV_ONE_UP) sounds.oneUp();
    if (events & EV_DASH) sounds.dash();
    if (events & EV_SHIELD_BREAK) sounds.shieldBreak();
    if (events & EV_ENEMY_SHOT) sounds.enemyShot();
    if (events & EV_CARRIER) sounds.carrier();
    if (events & EV_OVER) sounds.gameOver();
  }

  return { unlock, toggleMute, playEvents, isMuted: () => muted };
}
