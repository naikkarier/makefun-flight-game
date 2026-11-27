// Terbang Nusantara: deterministic screenshot scenes and the autopilot that flies them.
import { CFG } from './config.js';

// A greedy pilot: chase the next ring, avoid terrain, land when the runway is near or fuel is low.
export function autopilot(w) {
  const p = w.plane;
  const out = { up: false, down: false, left: false, right: false, confirm: false, pause: false, mute: false, pointer: null };
  if (w.phase !== 'flying') return out;
  const ring = w.nextRing();
  const rw = w.nextRunway();
  const terrainAhead = Math.max(w.terrainAt(p.x + 200), w.terrainAt(p.x + 400), w.terrainAt(p.x + 600));

  // Terrain avoidance always wins.
  if (terrainAhead > p.alt + 50) {
    out.up = true;
    out.right = true;
    return out;
  }

  // Low fuel: go for the runway, skip rings.
  const needRunway = p.fuel < 30 || !ring || (rw && ring.x > rw.x0);
  if (needRunway && rw) {
    const dist = rw.x0 - p.x;
    if (dist > 500) {
      // Cruise toward the runway at a safe altitude.
      if (p.alt < 110) out.up = true;
      if (p.alt > 140) out.down = true;
      out.right = true;
    } else {
      // Final approach: slow down and descend.
      if (p.alt > 14) out.down = true;
      if (p.speed > 130) out.left = true;
      if (p.speed < 100) out.right = true;
    }
    return out;
  }

  // Chase the ring.
  if (ring) {
    if (ring.alt > p.alt + 12) out.up = true;
    if (ring.alt < p.alt - 12) out.down = true;
    if (p.speed < 150) out.right = true;
    if (p.speed > 210) out.left = true;
  }
  return out;
}

// Step the world with the autopilot until cond() is true or the step budget runs out.
function runTo(w, cond, maxSteps) {
  let n = 0;
  while (n < maxSteps && !cond()) {
    const intent = autopilot(w);
    w.step(CFG.step, intent, false);
    n++;
  }
  return n;
}

// Set up a named scene. Returns a short label for the log.
export function sceneFor(shot, w) {
  if (shot === 'start') {
    w.phase = 'title';
    w.plane.x = 0;
    w.plane.alt = 120;
    w.plane.throttle = 55;
    w.plane.speed = 160;
    return 'title';
  }
  if (shot === 'play') {
    w.phase = 'flying';
    w.plane.x = 0;
    w.plane.alt = 60;
    w.plane.throttle = 55;
    w.plane.speed = 160;
    w.plane.fuel = 90;
    // Fly until a ring is just ahead and the plane is lined up on it.
    runTo(w, () => {
      const r = w.nextRing();
      return r && r.x - w.plane.x < 260 && Math.abs(r.alt - w.plane.alt) < 26;
    }, 60 * 40);
    return 'play';
  }
  if (shot === 'ring') {
    w.phase = 'flying';
    w.plane.x = 0;
    w.plane.alt = 60;
    w.plane.throttle = 55;
    w.plane.speed = 160;
    w.plane.fuel = 90;
    // Fly until the plane is on final approach to a runway.
    runTo(w, () => {
      const rw = w.nextRunway();
      return rw && rw.x0 - w.plane.x < 420 && w.plane.alt < 60;
    }, 60 * 90);
    return 'runway';
  }
  if (shot === 'end') {
    w.phase = 'flying';
    w.plane.x = 0;
    w.plane.alt = 60;
    w.plane.throttle = 55;
    w.plane.speed = 160;
    w.plane.fuel = 95;
    // Fly the whole mission: collect rings, land three times.
    runTo(w, () => w.phase === 'complete' || w.phase === 'over', 60 * 240);
    return w.phase;
  }
  return 'none';
}
