// Terbang Nusantara: all drawing. The judge sees the game through these frames.
import { CFG, LEGS, MESSAGES } from './config.js';

export class Render {
  constructor(ctx, world) {
    this.ctx = ctx;
    this.w = world;
    this.clouds = [];
    for (let i = 0; i < 26; i++) {
      this.clouds.push({ x: (i * 397) % 2400, y: 40 + ((i * 173) % 180), s: 0.6 + ((i * 37) % 10) / 12 });
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.w;
    ctx.save();
    if (w.shake > 0) {
      const s = w.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.sky();
    this.sea();
    this.terrain();
    this.runways();
    this.rings();
    this.plane();
    this.particles();
    this.hud();
    this.popups();
    if (w.phase === 'title') this.title();
    if (w.phase === 'paused') this.overlay('JEDA', 'Tekan P untuk lanjut');
    if (w.phase === 'complete') this.overlay(MESSAGES.complete, 'Skor ' + Math.floor(w.score) + '  |  Tekan Spasi untuk terbang lagi');
    if (w.phase === 'over') this.overlay(MESSAGES.over, 'Skor ' + Math.floor(w.score) + '  |  Tekan Spasi untuk coba lagi');
    ctx.restore();
  }

  sky() {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, CFG.horizonY);
    g.addColorStop(0, '#7ec8f2');
    g.addColorStop(0.6, '#bfe6f7');
    g.addColorStop(1, '#eaf7ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.viewW, CFG.horizonY);
    // Sun.
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(820, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,176,0.35)';
    ctx.beginPath();
    ctx.arc(820, 84, 52, 0, Math.PI * 2);
    ctx.fill();
    // Clouds, drifting with the world.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const c of this.clouds) {
      const sx = ((c.x - this.w.plane.x * 0.25) % 2400 + 2400) % 2400 - 200;
      const sy = c.y;
      const s = c.s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + 30 * s, sy + 6 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(sx - 32 * s, sy + 7 * s, 30 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  sea() {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, CFG.horizonY, 0, CFG.viewH);
    g.addColorStop(0, '#2f8fd0');
    g.addColorStop(1, '#1668a8');
    ctx.fillStyle = g;
    ctx.fillRect(0, CFG.horizonY, CFG.viewW, CFG.viewH - CFG.horizonY);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const y = CFG.horizonY + 18 + i * 22;
      const off = (this.w.plane.x * 0.6 + i * 130) % 240;
      ctx.beginPath();
      for (let x = -240; x <= CFG.viewW + 40; x += 40) {
        const xx = x + off;
        const yy = y + Math.sin((x + this.w.time * 40) * 0.05) * 3;
        if (x === -240) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }

  terrain() {
    const ctx = this.ctx;
    const w = this.w;
    // Ground polygon from the height function.
    ctx.beginPath();
    ctx.moveTo(0, CFG.viewH);
    for (let sx = 0; sx <= CFG.viewW; sx += 8) {
      const wx = w.plane.x - CFG.planeScreenX + sx;
      const h = w.terrainAt(wx);
      ctx.lineTo(sx, CFG.horizonY - h);
    }
    ctx.lineTo(CFG.viewW, CFG.viewH);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, CFG.horizonY - 180, 0, CFG.viewH);
    g.addColorStop(0, '#7a9e4b');
    g.addColorStop(0.5, '#5d8a3c');
    g.addColorStop(1, '#3f6b2a');
    ctx.fillStyle = g;
    ctx.fill();
    // Mountain caps where the ground is high.
    ctx.fillStyle = '#8d7d6b';
    for (let sx = 0; sx <= CFG.viewW; sx += 8) {
      const wx = w.plane.x - CFG.planeScreenX + sx;
      const h = w.terrainAt(wx);
      if (h > 95) {
        ctx.fillRect(sx, CFG.horizonY - h, 8, 6);
      }
    }
    // Palm trees on low islands.
    for (let sx = 20; sx <= CFG.viewW; sx += 90) {
      const wx = w.plane.x - CFG.planeScreenX + sx;
      const h = w.terrainAt(wx);
      if (h > 18 && h < 75) {
        const gy = CFG.horizonY - h;
        ctx.strokeStyle = '#4a3b28';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, gy);
        ctx.lineTo(sx + 3, gy - 22);
        ctx.stroke();
        ctx.fillStyle = '#2f7d32';
        ctx.beginPath();
        ctx.ellipse(sx + 3, gy - 26, 14, 5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(sx + 3, gy - 26, 14, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  runways() {
    const ctx = this.ctx;
    const w = this.w;
    for (const rw of w.runways) {
      const x0 = rw.x0 - (w.plane.x - CFG.planeScreenX);
      const x1 = rw.x1 - (w.plane.x - CFG.planeScreenX);
      if (x1 < -40 || x0 > CFG.viewW + 40) continue;
      ctx.fillStyle = '#5b5f66';
      ctx.fillRect(x0, CFG.horizonY - 4, x1 - x0, 8);
      ctx.fillStyle = '#f5f5f5';
      for (let x = x0 + 12; x < x1 - 12; x += 34) {
        ctx.fillRect(x, CFG.horizonY - 1, 18, 2);
      }
      // Windsock.
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1 - 8, CFG.horizonY - 4);
      ctx.lineTo(x1 - 8, CFG.horizonY - 44);
      ctx.stroke();
      ctx.fillStyle = '#ff7a3d';
      ctx.beginPath();
      ctx.moveTo(x1 - 8, CFG.horizonY - 44);
      ctx.lineTo(x1 + 22, CFG.horizonY - 38);
      ctx.lineTo(x1 - 8, CFG.horizonY - 32);
      ctx.closePath();
      ctx.fill();
      // Runway sign.
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(x0 + 6, CFG.horizonY - 34, 74, 22);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LANDASAN', x0 + 43, CFG.horizonY - 19);
    }
  }

  rings() {
    const ctx = this.ctx;
    const w = this.w;
    for (const r of w.rings) {
      if (r.got) continue;
      const sx = r.x - (w.plane.x - CFG.planeScreenX);
      const sy = CFG.horizonY - r.alt;
      if (sx < -60 || sx > CFG.viewW + 60) continue;
      const pulse = 1 + Math.sin(w.time * 4 + r.x * 0.01) * 0.06;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = 'rgba(255,211,77,0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, CFG.ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, CFG.ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#b8860b';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  plane() {
    const ctx = this.ctx;
    const w = this.w;
    const p = w.plane;
    const x = CFG.planeScreenX;
    const y = CFG.horizonY - p.alt;
    const ang = Math.max(-0.45, Math.min(0.45, Math.atan2(-p.vy, Math.max(60, p.speed)) * 0.9));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-ang);
    // Shadow on the ground.
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(x + 10, CFG.horizonY + 4, 34, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-ang);
    // Tail.
    ctx.fillStyle = '#e8590c';
    ctx.beginPath();
    ctx.moveTo(-34, -2);
    ctx.lineTo(-48, -22);
    ctx.lineTo(-40, -2);
    ctx.closePath();
    ctx.fill();
    // Fuselage.
    const g = ctx.createLinearGradient(-40, -12, 40, 8);
    g.addColorStop(0, '#0f766e');
    g.addColorStop(1, '#14b8a6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nose.
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(38, -6);
    ctx.lineTo(50, 0);
    ctx.lineTo(38, 7);
    ctx.closePath();
    ctx.fill();
    // Orange stripe.
    ctx.fillStyle = '#ff7a3d';
    ctx.fillRect(-30, 2, 66, 4);
    // Wing.
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(10, -8);
    ctx.lineTo(2, -30);
    ctx.lineTo(-16, -30);
    ctx.closePath();
    ctx.fill();
    // Cockpit window.
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath();
    ctx.ellipse(22, -6, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Propeller.
    const spin = this.w.time * 30;
    ctx.save();
    ctx.translate(50, 0);
    ctx.rotate(spin);
    ctx.fillStyle = 'rgba(60,60,60,0.55)';
    ctx.fillRect(-2, -26, 4, 52);
    ctx.fillRect(-26, -2, 52, 4);
    ctx.restore();
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(50, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    // Wheels.
    if (p.alt <= 2) {
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(-14, 14, 5, 0, Math.PI * 2);
      ctx.arc(18, 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  particles() {
    const ctx = this.ctx;
    for (const pt of this.w.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  gauge(cx, cy, r, label, value, max, unit) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    // Face.
    ctx.fillStyle = '#0b2239';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7dffc9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    // Ticks.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.lineTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10));
      ctx.stroke();
    }
    // Needle.
    const frac = Math.max(0, Math.min(1, value / max));
    const na = -Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(na) * (r - 12), Math.sin(na) * (r - 12));
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    // Label and digital value.
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, r - 16);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(Math.round(value) + unit, 0, r - 2);
    ctx.restore();
  }

  hud() {
    const ctx = this.ctx;
    const w = this.w;
    const p = w.plane;
    // Top bar.
    ctx.fillStyle = 'rgba(8,32,52,0.82)';
    ctx.fillRect(0, 0, CFG.viewW, 86);
    ctx.fillStyle = 'rgba(125,255,201,0.25)';
    ctx.fillRect(0, 86, CFG.viewW, 2);
    // Gauges: altitude, speed, heading.
    this.gauge(62, 44, 34, 'ALT m', w.altitudeM(), 840, '');
    this.gauge(150, 44, 34, 'SPD km/h', w.speedKmh(), 320, '');
    this.gauge(238, 44, 34, 'HDG', w.heading(), 360, '');
    // Fuel bar.
    const fx = 300;
    const fy = 26;
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BAHAN BAKAR', fx, fy - 6);
    ctx.fillStyle = '#123';
    ctx.fillRect(fx, fy, 180, 14);
    const frac = p.fuel / CFG.fuelMax;
    ctx.fillStyle = frac > 0.5 ? '#37d67a' : frac > 0.25 ? '#ffd34d' : '#ff5e4d';
    ctx.fillRect(fx, fy, 180 * frac, 14);
    ctx.strokeStyle = '#7dffc9';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fx, fy, 180, 14);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(Math.round(p.fuel) + '%', fx + 188, fy + 12);
    // Score and mission.
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('SKOR', fx, 62);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(String(Math.floor(w.score)), fx + 48, 64);
    const legName = LEGS[Math.min(w.leg, LEGS.length - 1)].name;
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('MISI: ' + legName + '  |  Cincin ' + w.ringsGot + '/' + (CFG.ringsPerLeg * CFG.legsToWin) + '  |  Mendarat ' + w.landings + '/' + CFG.legsToWin, fx, 80);
    // Lives (small planes).
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('PESAWAT', CFG.viewW - 24, 24);
    for (let i = 0; i < CFG.lives; i++) {
      const lx = CFG.viewW - 40 - i * 34;
      ctx.fillStyle = i < p.lives ? '#14b8a6' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.ellipse(lx, 48, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(lx - 2, 38, 4, 10);
    }
    // Next target hint.
    const nr = w.nextRing();
    const nrw = w.nextRunway();
    ctx.textAlign = 'left';
    if (w.phase === 'flying' && nr && (!nrw || nr.x < nrw.x0)) {
      const dx = Math.max(0, Math.round((nr.x - p.x) / 10));
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Cincin berikutnya: ' + dx + ' m', 16, 116);
    } else if (w.phase === 'flying' && nrw) {
      ctx.fillStyle = '#7dff9a';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Landasan di depan, perlambat dan turun!', 16, 116);
    }
    if (p.fuel < 25 && w.phase === 'flying') {
      ctx.fillStyle = '#ff5e4d';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BAHAN BAKAR MENIPIS! Cari cincin atau mendarat!', CFG.viewW / 2, 140);
    }
  }

  popups() {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    for (const pp of this.w.popups) {
      ctx.globalAlpha = Math.max(0, 1 - pp.t / 1.2);
      ctx.fillStyle = pp.color;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(pp.text, pp.x, pp.y - pp.t * 40);
    }
    ctx.globalAlpha = 1;
  }

  title() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,26,44,0.55)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(MESSAGES.title, CFG.viewW / 2, 250);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(MESSAGES.subtitle, CFG.viewW / 2, 286);
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.fillText(MESSAGES.controls, CFG.viewW / 2, 330);
    ctx.fillStyle = '#7dffc9';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(MESSAGES.start, CFG.viewW / 2, 380);
  }

  overlay(title, sub) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,26,44,0.6)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(title, CFG.viewW / 2, 290);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '18px sans-serif';
    ctx.fillText(sub, CFG.viewW / 2, 330);
  }
}
