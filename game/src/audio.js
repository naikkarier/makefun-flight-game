// Tiny WebAudio synth: engine hum, ring chime, crash, landing, wind.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
    this.engineGain = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  ring() {
    this.tone(880, 0.18, 'sine', 0.16);
    this.tone(1318, 0.26, 'sine', 0.12, 0.07);
  }

  land() {
    this.tone(523, 0.16, 'triangle', 0.16);
    this.tone(659, 0.16, 'triangle', 0.16, 0.12);
    this.tone(784, 0.3, 'triangle', 0.16, 0.24);
  }

  crash() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const dur = 0.4;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(t0);
    this.tone(110, 0.35, 'sawtooth', 0.14);
  }

  click() {
    this.tone(660, 0.07, 'square', 0.07);
  }

  startEngine(throttle) {
    if (!this.ctx || this.muted || this.engine) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(50 + throttle * 0.5, this.ctx.currentTime);
    g.gain.setValueAtTime(0.035, this.ctx.currentTime);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(320, this.ctx.currentTime);
    o.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    o.start();
    this.engine = o;
    this.engineGain = g;
  }

  setEngine(throttle) {
    if (!this.engine || !this.ctx) return;
    const f = 50 + throttle * 0.55;
    this.engine.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08);
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.03 + throttle * 0.00012, this.ctx.currentTime, 0.1);
  }

  stopEngine() {
    if (this.engine) {
      try { this.engine.stop(); } catch (e) { /* already stopped */ }
      this.engine = null;
      this.engineGain = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }
}
