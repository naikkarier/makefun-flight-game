// Terbang Nusantara: the pure flight simulation.
import { CFG, LEGS } from './config.js';
import { mulberry32 } from './random.js';

export const EVT_RING = 1;
export const EVT_LAND = 2;
export const EVT_CRASH = 4;
export const EVT_COMPLETE = 8;
export const EVT_OVER = 16;
export const EVT_FUEL_LOW = 32;

const LEG_LEN = 2700;
const RING_GAP = 420;

function smooth(a, b, t) {
  const u = (1 - Math.cos(t * Math.PI)) / 2;
  return a + (b - a) * u;
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.time = 0;
    this.phase = 'title';
    this.leg = 0;
    this.score = 0;
    this.ringsGot = 0;
    this.landings = 0;
    this.best = 0;
    this.plane = { x: 0, alt: 0, vy: 0, speed: 0, throttle: 0, fuel: CFG.fuelMax, lives: CFG.lives };
    this.popups = [];
    this.particles = [];
    this.shake = 0;
    this.fuelWarned = false;
    this.lastRunwayX = 0;
    this.buildWorld();
    this.spawnRings();
  }

  buildWorld() {
    // Terrain control points every 160 px, seeded per leg.
    this.terrainPts = [];
    const total = LEG_LEN * LEGS.length + 600;
    this.totalLen = total;
    for (let x = 0; x <= total; x += 160) {
      const r = this.rng();
      let h = 0;
      if (r < 0.42) h = 0;
      else if (r < 0.78) h = 20 + this.rng() * 55;
      else h = 80 + this.rng() * 40;
      this.terrainPts.push({ x, h });
    }
    // Runway flats: one at the end of each leg.
    this.runways = [];
    for (let i = 0; i < LEGS.length; i++) {
      const x0 = (i + 1) * LEG_LEN - CFG.runwayLength / 2;
      this.runways.push({ x0, x1: x0 + CFG.runwayLength, leg: i });
    }
  }

  terrainAt(x) {
    for (const rw of this.runways) {
      if (x >= rw.x0 && x <= rw.x1) return 0;
    }
    const pts = this.terrainPts;
    if (x <= pts[0].x) return pts[0].h;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (x >= a.x && x <= b.x) return smooth(a.h, b.h, (x - a.x) / (b.x - a.x));
    }
    return pts[pts.length - 1].h;
  }

  spawnRings() {
    this.rings = [];
    for (let leg = 0; leg < LEGS.length; leg++) {
      const base = leg * LEG_LEN + 320;
      const alts = LEGS[leg].ringAlt;
      for (let i = 0; i < CFG.ringsPerLeg; i++) {
        const x = base + i * RING_GAP;
        // Keep every ring safely above the terrain at its x.
        const alt = Math.max(alts[i % alts.length], this.terrainAt(x) + 70);
        this.rings.push({ x, alt, got: false, leg });
      }
    }
  }

  nextRing() {
    for (const r of this.rings) if (!r.got && r.x > this.plane.x - 40) return r;
    return null;
  }

  nextRunway() {
    for (const rw of this.runways) if (rw.x1 > this.plane.x - 40) return rw;
    return null;
  }

  addPopup(text, x, y, color) {
    this.popups.push({ text, x, y, color: color || '#fff', t: 0 });
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = 40 + this.rng() * 120;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: 0.7 + this.rng() * 0.4, color });
    }
  }

  respawn() {
    const p = this.plane;
    p.x = this.lastRunwayX + 10;
    p.alt = 80;
    p.vy = 0;
    p.speed = 120;
    p.throttle = 50;
    p.fuel = CFG.fuelRespawn;
    this.fuelWarned = false;
  }

  step(dt, intent, attract) {
    let ev = 0;
    this.time += dt;
    const p = this.plane;

    if (this.phase === 'title' || attract) {
      // Gentle autopilot behind the title: cruise and bob.
      p.throttle = 55;
      p.speed = CFG.speedMin + (p.throttle / 100) * (CFG.speedMax - CFG.speedMin);
      p.x += p.speed * dt;
      const target = 180 + Math.sin(this.time * 0.5) * 60;
      p.alt += (target - p.alt) * Math.min(1, dt * 1.5);
      p.vy = 0;
      if (p.x > this.totalLen - 800) p.x = 0;
      this.updateFx(dt);
      return ev;
    }

    if (this.phase === 'paused') return ev;
    if (this.phase === 'complete' || this.phase === 'over') {
      this.updateFx(dt);
      return ev;
    }

    // Throttle.
    if (intent.right) p.throttle = Math.min(100, p.throttle + CFG.throttleAccel * dt);
    if (intent.left) p.throttle = Math.max(0, p.throttle - CFG.throttleDecel * dt);
    p.speed = CFG.speedMin + (p.throttle / 100) * (CFG.speedMax - CFG.speedMin);

    // Pitch: up climbs, down descends; low speed makes the plane sink.
    let targetVy = 0;
    if (intent.up) targetVy = CFG.climbRate;
    if (intent.down) targetVy = -CFG.climbRate;
    const sink = p.speed < CFG.liftSpeed ? CFG.sinkRate * (1 - p.speed / CFG.liftSpeed) : 0;
    p.vy += (targetVy - sink - p.vy) * Math.min(1, dt * 4);
    p.alt += p.vy * dt;
    if (p.alt < 0) p.alt = 0;
    if (p.alt > 420) { p.alt = 420; if (p.vy > 0) p.vy = 0; }
    p.x += p.speed * dt;
    this.score += p.speed * dt * CFG.distanceScore * 0.02;

    // Fuel.
    const drain = CFG.fuelDrainIdle + (p.throttle / 100) * (CFG.fuelDrainFull - CFG.fuelDrainIdle);
    p.fuel = Math.max(0, p.fuel - drain * dt);
    if (p.fuel < 25 && !this.fuelWarned) {
      this.fuelWarned = true;
      ev |= EVT_FUEL_LOW;
    }
    if (p.fuel > 30) this.fuelWarned = false;

    // Rings.
    for (const r of this.rings) {
      if (r.got) continue;
      const dx = r.x - p.x;
      const dy = r.alt - p.alt;
      if (Math.abs(dx) < 26 && Math.abs(dy) < CFG.ringRadius + 10) {
        r.got = true;
        this.ringsGot++;
        this.score += CFG.ringScore;
        p.fuel = Math.min(CFG.fuelMax, p.fuel + CFG.fuelPerRing);
        ev |= EVT_RING;
        this.addPopup('+' + CFG.ringScore, CFG.planeScreenX + 40, CFG.horizonY - p.alt - 40, '#ffd34d');
        this.burst(CFG.planeScreenX, CFG.horizonY - p.alt, '#ffd34d', 14);
      }
    }

    // Runway landing.
    const rw = this.nextRunway();
    if (rw && p.x >= rw.x0 && p.x <= rw.x1) {
      if (p.alt <= CFG.landAltMax && p.speed <= CFG.landSpeedMax) {
        this.landings++;
        this.score += CFG.runwayScore;
        p.fuel = CFG.fuelMax;
        this.lastRunwayX = rw.x0;
        ev |= EVT_LAND;
        this.addPopup('MENDARAT +' + CFG.runwayScore, CFG.planeScreenX, CFG.horizonY - 90, '#7dff9a');
        this.burst(CFG.planeScreenX, CFG.horizonY - 10, '#7dff9a', 18);
        p.alt = 0;
        p.vy = 0;
        p.speed = 90;
        p.throttle = 35;
        if (this.landings >= CFG.legsToWin) {
          this.phase = 'complete';
          ev |= EVT_COMPLETE;
          this.best = Math.max(this.best, Math.floor(this.score));
        } else {
          this.leg = this.landings;
        }
      }
    }

    // Crash into terrain.
    const ground = this.terrainAt(p.x);
    if (p.alt <= ground && p.alt < 420) {
      const onRunway = rw && p.x >= rw.x0 && p.x <= rw.x1;
      if (!onRunway || p.speed > CFG.landSpeedMax + 40) {
        p.lives--;
        ev |= EVT_CRASH;
        this.shake = 0.5;
        this.burst(CFG.planeScreenX, CFG.horizonY - p.alt, '#ff6b5e', 22);
        if (p.lives <= 0) {
          this.phase = 'over';
          ev |= EVT_OVER;
          this.best = Math.max(this.best, Math.floor(this.score));
        } else {
          this.respawn();
        }
      }
    }

    // Fuel out while airborne: glide down, then crash.
    if (p.fuel <= 0 && p.alt > 0) {
      p.throttle = 0;
      p.speed = Math.max(50, p.speed - 40 * dt);
    }

    this.updateFx(dt);
    return ev;
  }

  updateFx(dt) {
    for (const pp of this.popups) pp.t += dt;
    this.popups = this.popups.filter((pp) => pp.t < 1.2);
    for (const pt of this.particles) {
      pt.t += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.t < pt.life);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
  }

  heading() {
    // Heading in degrees: east is 090, adjusted by climb/descent.
    const climb = Math.max(-22, Math.min(22, (this.plane.vy / CFG.climbRate) * 22));
    return Math.round(90 - climb);
  }

  altitudeM() {
    return Math.round(this.plane.alt * 2);
  }

  speedKmh() {
    return Math.round(this.plane.speed * 1.2);
  }
}
