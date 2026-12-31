import { flick } from '../skill/hand-gestures/hands.js';
import { sound } from '../sound.js';
export const SCALES = { 'Raag Bhupali': [0,2,4,7,9], 'Minor pentatonic': [0,3,5,7,10], 'Hirajoshi': [0,2,3,7,8], 'Raag Malkauns': [0,3,5,8,10], 'Major': [0,2,4,5,7,9,11] };
const NAMES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const INK = ['#ffd84d','#ff7a59','#7be0c3','#9db8ff','#ff9ed2','#d8f06a'];
const MAX = 6, len = (s) => Math.hypot(s.a.x - s.b.x, s.a.y - s.b.y);

export class Strings {
  id = 'strings'; label = 'Strings'; hint = 'Pinch with both hands and pull apart. Let go. Flick it.';
  constructor() { this.scale = 'Raag Bhupali'; this.reset(); }
  reset() { this.list = []; this.draft = null; this.held = null; this.bits = []; this.n = 0; }
  pitch(l) { // longer is lower, over two and a half octaves
    const sc = SCALES[this.scale], steps = Math.floor(sc.length * 2.5), k = Math.round((1 - Math.min(1, Math.max(0, (l - .14) / .95))) * steps);
    return 48 + 12 * Math.floor(k / sc.length) + sc[k % sc.length];
  }
  tune(s) { s.midi = this.pitch(len(s)); s.name = NAMES[s.midi % 12] + (Math.floor(s.midi / 12) - 1); }
  setScale(k) { this.scale = k; this.list.forEach((s) => this.tune(s)); }
  play(s, at, vel, view) {
    s.amp = Math.min(1, .35 + vel * .65); s.at = at; s.t = 0;
    const x = s.a.x + (s.b.x - s.a.x) * at, y = s.a.y + (s.b.y - s.a.y) * at;
    for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, v = .1 + Math.random() * .5 * vel; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: s.c }); }
    sound.pluck(440 * 2 ** ((s.midi - 69) / 12), vel, (x / view.aspect - .5) * 1.4);
  }
  update(f, dt, view) {
    const P = f.hands.filter((h) => h.pinch.on);
    if (this.draft && P.length < 2) { const s = this.draft; this.draft = null; if (len(s) > .14) { this.list.push(s); this.play(s, .5, .4, view); } }
    if (this.held && !P.includes(this.held.hand)) { if (len(this.held.s) < .1) this.list = this.list.filter((s) => s !== this.held.s); this.held = null; }
    if (!this.held && !this.draft) for (const e of f.events) if (e.type === 'pinchstart') for (const s of this.list) for (const k of ['a', 'b'])
      if (Math.hypot(s[k].x - e.x, s[k].y - e.y) < .06) this.held = { s, k, hand: e.hand };
    if (this.held) { const { s, k, hand } = this.held; s[k] = { x: hand.pinch.x, y: hand.pinch.y }; this.tune(s); }
    else if (P.length === 2 && (this.draft || this.list.length < MAX)) {
      this.draft ||= { c: INK[this.n++ % INK.length], amp: 0, t: 0, at: .5, cool: 0 };
      this.draft.a = { x: P[0].pinch.x, y: P[0].pinch.y }; this.draft.b = { x: P[1].pinch.x, y: P[1].pinch.y }; this.tune(this.draft);
    }
    for (const s of this.list) {
      s.t += dt; s.amp *= Math.exp(-dt * 2.1); s.cool = Math.max(0, (s.cool || 0) - dt);
      if (!this.draft && !this.held && !s.cool) for (const h of f.hands) { const k = flick(h, s.a, s.b, .55); if (k) { this.play(s, k.at, Math.min(1, k.speed / 3.5), view); s.cool = .11; break; } }
    }
    this.bits = this.bits.filter((b) => (b.life -= dt * 1.7) > 0); this.bits.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += dt * .7; });
  }
  draw(g, view) {
    const all = this.draft ? [...this.list, this.draft] : this.list;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of all) {
      const L = len(s) || 1e-4, nx = -(s.b.y - s.a.y) / L, ny = (s.b.x - s.a.x) / L;
      g.beginPath();
      for (let i = 0; i <= 60; i++) { // the first five harmonics of a string plucked at s.at
        const u = i / 60; let d = 0;
        for (let n = 1; n <= 5; n++) d += Math.sin(n * Math.PI * u) * Math.sin(n * Math.PI * s.at) / (n * n) * Math.cos(n * s.t * 46);
        d *= s.amp * .045; const x = s.a.x + (s.b.x - s.a.x) * u + nx * d, y = s.a.y + (s.b.y - s.a.y) * u + ny * d;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = s.c; g.globalAlpha = .18 + s.amp * .25; g.lineWidth = .022; g.stroke();
      g.globalAlpha = 1; g.lineWidth = .0065; g.stroke(); g.strokeStyle = '#fffdf4'; g.lineWidth = .0022; g.stroke();
      for (const p of [s.a, s.b]) { g.fillStyle = s.c; g.beginPath(); g.arc(p.x, p.y, .011, 0, 7); g.fill(); }
      const e = s.a.x < s.b.x ? s.a : s.b; view.text(g, s.name, e.x - .02, e.y + .008, .03, s.c, 'right');
    }
    for (const b of this.bits) { g.globalAlpha = b.life; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, .005 * b.life + .001, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
}
