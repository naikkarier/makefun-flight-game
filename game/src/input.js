// Keyboard and pointer input, converted to a small intent object.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.queue = [];
    this.pointer = null;
    this.canvas = canvas;
    this.onKey = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.queue.push(k);
      this.keys.add(k);
    };
    this.onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    this.onDown = (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = (e.clientX - r.left) * (canvas.width / r.width);
      const sy = (e.clientY - r.top) * (canvas.height / r.height);
      this.pointer = { x: sx, y: sy };
      this.queue.push('pointer');
    };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onDown);
  }

  take() {
    const out = { up: false, down: false, left: false, right: false, confirm: false, pause: false, mute: false, pointer: null };
    for (const k of this.queue) {
      if (k === 'arrowup' || k === 'w') out.up = true;
      if (k === 'arrowdown' || k === 's') out.down = true;
      if (k === 'arrowleft' || k === 'a') out.left = true;
      if (k === 'arrowright' || k === 'd') out.right = true;
      if (k === ' ' || k === 'enter') out.confirm = true;
      if (k === 'p' || k === 'escape') out.pause = true;
      if (k === 'm') out.mute = true;
      if (k === 'pointer') out.pointer = this.pointer;
    }
    this.queue.length = 0;
    // Held keys also steer.
    if (this.keys.has('arrowup') || this.keys.has('w')) out.up = true;
    if (this.keys.has('arrowdown') || this.keys.has('s')) out.down = true;
    if (this.keys.has('arrowleft') || this.keys.has('a')) out.left = true;
    if (this.keys.has('arrowright') || this.keys.has('d')) out.right = true;
    return out;
  }
}
