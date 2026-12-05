// Bruitages discrets synthétisés (Web Audio), sans voix. Désactivables.
export class Sons {
  constructor() { this.on = true; this.ctx = null; this.master = null; }
  _init() {
    if (this.ctx) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.18; this.master.connect(this.ctx.destination); } catch { this.ctx = null; }
  }
  /** À appeler depuis un geste utilisateur (exigence iOS). */
  debloquer() { this._init(); if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); }
  _tone(f0, f1, dur, type = "sine", vol = 1, delay = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  coupe(i = 0) { this._tone(520 + i * 60, 180, 0.12, "triangle", 0.8); this._tone(900 + i * 80, 400, 0.08, "sine", 0.3); }
  bien() { this._tone(660, 990, 0.16, "sine", 0.7); this._tone(990, 1320, 0.18, "sine", 0.5, 0.09); }
  combo(n) { for (let i = 0; i < Math.min(n, 4); i++) this._tone(500 + i * 130, 700 + i * 130, 0.12, "sine", 0.55, i * 0.07); }
  vague() { this._tone(392, 523, 0.2, "sine", 0.6); this._tone(523, 659, 0.25, "sine", 0.5, 0.15); }
  fin() { this._tone(523, 784, 0.3, "sine", 0.6); this._tone(659, 988, 0.35, "sine", 0.45, 0.18); }
  dispose() { try { this.ctx && this.ctx.close(); } catch {} this.ctx = null; }
}
