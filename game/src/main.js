// Terbang Nusantara: boot, loop, state machine, sounds.
import { CFG, MESSAGES } from './config.js';
import { hashSeed } from './random.js';
import { World, EVT_RING, EVT_LAND, EVT_CRASH, EVT_COMPLETE, EVT_OVER, EVT_FUEL_LOW } from './world.js';
import { Render } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { sceneFor, autopilot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed') || 'terbang-1';
const shotParam = params.get('shot') || '';
const autoParam = params.get('auto') === '1';
const seed = hashSeed(seedParam);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = new World(seed);
const render = new Render(ctx, world);
const input = new Input(canvas);
const sfx = new Sfx();

let last = performance.now();
let acc = 0;
let shotDone = false;

function handleEvents(ev) {
  if (ev & EVT_RING) sfx.ring();
  if (ev & EVT_LAND) sfx.land();
  if (ev & EVT_CRASH) sfx.crash();
  if (ev & EVT_COMPLETE) sfx.land();
  if (ev & EVT_OVER) sfx.crash();
  if (ev & EVT_FUEL_LOW) sfx.tone(440, 0.2, 'square', 0.08);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const intent = autoParam && world.phase === 'flying' ? autopilot(world) : input.take();

  if (intent.mute) {
    const m = sfx.toggleMute();
    document.getElementById('mute').textContent = m ? 'Suara: mati' : 'Suara: hidup';
  }
  if (intent.pause && world.phase === 'flying') {
    world.phase = 'paused';
  } else if (intent.pause && world.phase === 'paused') {
    world.phase = 'flying';
  }

  if (world.phase === 'title' && (intent.confirm || intent.pointer)) {
    sfx.ensure();
    sfx.click();
    world.phase = 'flying';
    world.plane.x = 0;
    world.plane.alt = 0;
    world.plane.vy = 0;
    world.plane.speed = 90;
    world.plane.throttle = 40;
    world.plane.fuel = CFG.fuelMax;
    sfx.startEngine(world.plane.throttle);
  } else if ((world.phase === 'complete' || world.phase === 'over') && intent.confirm) {
    sfx.click();
    world.reset(seed);
    world.phase = 'flying';
    world.plane.x = 0;
    world.plane.alt = 0;
    world.plane.speed = 90;
    world.plane.throttle = 40;
    sfx.startEngine(world.plane.throttle);
  }

  if (world.phase === 'flying') {
    acc += dt;
    while (acc >= CFG.step) {
      const ev = world.step(CFG.step, intent, false);
      handleEvents(ev);
      acc -= CFG.step;
    }
    sfx.setEngine(world.plane.throttle);
  } else if (world.phase === 'title') {
    acc += dt;
    while (acc >= CFG.step) {
      world.step(CFG.step, intent, true);
      acc -= CFG.step;
    }
  } else {
    world.step(0, intent, false);
    sfx.stopEngine();
  }

  render.draw();
}

// Screenshot mode: set the scene once, draw one frame, stop.
if (shotParam) {
  const label = sceneFor(shotParam, world);
  render.draw();
  document.title = 'Terbang Nusantara - ' + label;
  shotDone = true;
} else {
  requestAnimationFrame(frame);
}

export { shotDone };
