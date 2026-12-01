[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/tanakatsu33/aegis-orbit/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/tanakatsu33/aegis-orbit/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# AEGIS ORBIT — Last Ring of the Relay

An original 2D canvas arcade wave-defence game, written from scratch with no libraries, no build
step and no network requests. Every sprite is vector art drawn in code; every sound is synthesised
with WebAudio when it plays.

You pilot a small ring guardian defending the relay core at the bottom of the screen. Rogue
salvage drones dive at the core in escalating waves. Shoot them before they get there, chain kills
for a combo multiplier, and dive low to catch the energy cells they drop. Cells caught below the
dashed line score double, but that's where the drones are headed.

## The rules in ten seconds

- Drones that reach the core breach its hull. **Three breaches cost a ship**, and so does any drone
  or plasma orb that touches you.
- Kills inside a 2.4 s window chain: every 3 chained kills add **+1 to the multiplier** (up to x8).
  Getting hit resets it.
- Energy cells are **credits**: 25 credits buy an extra ship (1UP).
- Powers drop from wrecks: **S** spread shot (three-way fan) and **O** shield (absorbs one hit).
- Clearing a wave pays a hull bonus. A wave with no core breach also pays **PERFECT DEFENCE**.

## Threats

| Drone | Behaviour | Points |
| --- | --- | --- |
| Diver (orange dart) | hovers and shows a dashed aim line, then plunges at the core | 100 |
| Weaver (magenta) | snakes down and fires plasma at you | 150 |
| Splitter (orange hexagon) | crawls at the core, bursts into two fast shards | 250 |
| Carrier (every 5th wave) | hangs overhead, launches drones, fans plasma | 5000 |

Waves escalate in a readable way. Each wave brings a new kind or formation (column, vee, sweep,
pincer, rain), and the banner states the speed increase. From wave 6, formations come in mirrored
pairs. The drone nearest the core always wears red target brackets.

## Controls

| Action | Keys / mouse |
| --- | --- |
| Move | mouse (the ship follows the cursor), arrow keys or WASD |
| Fire | Space, or hold the mouse button |
| Dash | Shift: a burst with brief invulnerability; the cooldown shows bottom-left |
| Start | Space, Enter or click |
| Restart | R or click on the game-over screen (R also restarts mid-run) |
| Pause | P or Esc |
| Mute | M |

## Run it locally

Node 22.18 or later, nothing to install:

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. `?seed=N` fixes a run. `?shot=start|play|carrier|over&seed=1`
stages the deterministic screenshot scenes listed in `shots.json`.

Hand-in (writes `game/`, `screenshots/` and `dossier.json` to the output directory):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## File map

| Path | Job |
| --- | --- |
| `main.ts` | hand-in program: copies `game/` and `screenshots/`, writes `dossier.json` with the kit library |
| `serve.ts` | tiny static server for local play |
| `vendor/makefun-game.ts` | the kit's dossier library, unchanged |
| `shots.json` | the four screenshot scenes and their query strings |
| `screenshots/` | renders of those scenes from this game's own code (headless Chrome) |
| `game/index.html` | the page: one canvas and one module script |
| `game/src/main.js` | boot, the frame loop, input-to-action wiring, best score, announcements |
| `game/src/flow.js` | the state machine: title → play ↔ wave clear → game over, plus pause |
| `game/src/world.js` | starfield, core, wave spawning, collisions, combo, cells, credits, lives |
| `game/src/player.js` | the ring guardian: movement, auto-fire, dash, powers |
| `game/src/drones.js` | drone kinds, wave plans and formations, carrier, dive tells, nearest threat |
| `game/src/bullets.js` | laser bolts and plasma orbs |
| `game/src/effects.js` | sparks, floating score text, screen shake, flashes |
| `game/src/hud.js` | score, lives, core hull, wave, credits, combo, meters, wave banner |
| `game/src/screens.js` | title card, wave-clear tally, pause and game-over cards |
| `game/src/render.js` | the scene painter: scaling, parallax stars, relay ring, entities, overlays |
| `game/src/sprites.js` | vector sprites: ship, drones, carrier, core, cells, power capsules |
| `game/src/paint.js` | text, panel and meter helpers |
| `game/src/audio.js` | WebAudio synth: laser, explosions, pickups, alarm, jingles; M to mute |
| `game/src/input.js` | keyboard and mouse, mapped into the 1280×720 field |
| `game/src/shots.js` | deterministic screenshot staging driven by an autopilot |
| `game/src/events.js` | the step's event flags |
| `game/src/config.js` | every tuning number and the palette |
| `game/src/random.js` | seeded random stream |

## License

MIT, see `LICENSE`.
