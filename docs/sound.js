// All sound is made here from numbers. No samples.
let ac = null, out = null; const strings = new Map();
export const sound = {
  on: true,
  start() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .8; out.connect(g).connect(ac.destination); }
    ac.resume();
  },
  toggle() { this.on = !this.on; return this.on; },
  /** Plucked string (Karplus-Strong): a burst of noise going round a loop and losing its edge. */
  pluck(freq, vel = .7, pan = 0, at = .3) {
    if (!ac || !this.on) return;
    const key = Math.round(freq * 10);
    if (!strings.has(key)) {
      const sr = ac.sampleRate, n = Math.floor(sr * 2.6), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = sr / freq - .5, L = Math.floor(N), fr = N - L;
      const ring = new Float32Array(L + 1).map(() => Math.random() * 2 - 1), pick = Math.max(1, Math.floor(L * at));
      const burst = ring.map((v, i) => v - ring[(i + pick) % ring.length] * .8);
      let prev = 0;
      for (let i = 0; i < n; i++) {
        const src = i <= L ? burst[i] : (1 - fr) * d[i - L] + fr * d[i - L - 1];
        const y = i <= L ? src : (src + prev) * .5 * .9985; prev = src; d[i] = y;
      }
      let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] /= m;
      strings.set(key, b);
    }
    const s = ac.createBufferSource(); s.buffer = strings.get(key);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 6500 * vel;
    const g = ac.createGain(); g.gain.value = .12 + .5 * vel; const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan));
    s.connect(f).connect(g).connect(p).connect(out); s.start();
  },
  /** A little voice: glides through a list of [Hz, seconds]. */
  voice(notes, type = 'sine', vol = .16) {
    if (!ac || !this.on) return;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; let t = ac.currentTime;
    o.frequency.setValueAtTime(notes[0][0], t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015);
    for (const [f, d] of notes) { t += d; o.frequency.exponentialRampToValueAtTime(f, t); }
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g).connect(out); o.start(); o.stop(t + .15);
  },
  shutter() { this.voice([[1900, .01], [300, .05]], 'square', .05); },
};
