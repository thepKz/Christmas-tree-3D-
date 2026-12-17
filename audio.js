// Synthesised music box (Web Audio, no audio files). Plays "Silent Night" (Gruber, 1818 — public domain).
const N = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79 };
// [note, eighths] in 6/8
const MELODY = [
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['B4', 6], ['C5', 4], ['C5', 2], ['G4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['F5', 3], ['D5', 1], ['B4', 2], ['C5', 6], ['E5', 6],
  ['C5', 3], ['G4', 1], ['E4', 2], ['G4', 3], ['F4', 1], ['D4', 2], ['C4', 12],
];
const EIGHTH = 0.26;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class MusicBox {
  constructor() { this.ctx = null; this.on = false; this.timer = null; }

  #ensure() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain(); this.out.gain.value = 0.5;
    // short feedback delay = a little room around the box
    const delay = this.ctx.createDelay(); delay.delayTime.value = 0.23;
    const fb = this.ctx.createGain(); fb.gain.value = 0.28;
    const wet = this.ctx.createGain(); wet.gain.value = 0.35;
    this.out.connect(this.ctx.destination);
    this.out.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.ctx.destination);
  }

  #pluck(freq, when, vol = 0.18, len = 2.2, dest = this.out) {
    const c = this.ctx;
    for (const [mult, v, type] of [[1, 1, 'sine'], [2, 0.35, 'sine'], [3.01, 0.12, 'triangle']]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vol * v, when + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, when + len / mult);
      o.connect(g); g.connect(dest);
      o.start(when); o.stop(when + len + 0.1);
    }
  }

  #loop() {
    if (!this.on) return;
    let t = this.ctx.currentTime + 0.1;
    for (const [n, d] of MELODY) {
      this.#pluck(hz(N[n] + 12), t, 0.18, 2.2, this.bus);
      if (d >= 6) this.#pluck(hz(N[n]), t, 0.07, 3, this.bus); // soft lower octave on long notes
      t += d * EIGHTH;
    }
    const total = (t - this.ctx.currentTime) + EIGHTH * 6; // rest between verses
    this.timer = setTimeout(() => this.#loop(), total * 1000 - 200);
  }

  start() {
    this.#ensure(); this.ctx.resume();
    if (this.on) return;
    this.on = true;
    this.bus = this.ctx.createGain(); this.bus.connect(this.out); // fresh bus per play, so stop can drop queued notes
    this.#loop();
  }
  stop() {
    this.on = false; clearTimeout(this.timer);
    const bus = this.bus; this.bus = null;
    if (bus) { bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); setTimeout(() => bus.disconnect(), 2000); }
  }
  toggle() { this.on ? this.stop() : this.start(); return this.on; }

  // Sparkle when a lantern settles or is opened (works even with the melody off).
  chime(count = 3) {
    this.#ensure(); this.ctx.resume();
    const scale = [N.C5, N.D5, N.E5, N.G5, N.A4 + 12];
    const t = this.ctx.currentTime;
    for (let i = 0; i < count; i++) this.#pluck(hz(scale[(Math.random() * scale.length) | 0] + 12), t + i * 0.09, 0.08, 1.4);
  }

  whoosh() {
    this.#ensure(); this.ctx.resume();
    const c = this.ctx, len = 1.4, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length) ** 2;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, c.currentTime); f.frequency.exponentialRampToValueAtTime(1800, c.currentTime + len);
    g.gain.value = 0.12;
    src.connect(f); f.connect(g); g.connect(this.out); src.start();
  }
}
