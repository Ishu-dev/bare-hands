// Your hand throws a shadow on a wall. Hold a hand sign and the shadow grows the rest of an animal. Let go and it runs off.
import { sound } from '../sound.js';
const FLOOR = .9, SIGNS = { peace: 'rabbit', horns: 'fox', ok: 'peacock' };
const VOICE = { rabbit: [[900,.05],[1500,.05],[1100,.06]], fox: [[500,.05],[900,.09],[420,.12]], peacock: [[620,.16],[980,.22],[560,.25]], bird: [[2100,.05],[2900,.06],[2300,.05],[3100,.07]] };
const blob = (g, x, y, rx, ry, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), r, 0, 7); g.fill(); };
const taper = (g, a, b, w0, w1) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), n = [-Math.sin(d), Math.cos(d)]; g.beginPath(); g.moveTo(a[0] + n[0]*w0, a[1] + n[1]*w0); g.quadraticCurveTo((a[0]+b[0])/2 + n[0]*w0*1.25, (a[1]+b[1])/2 + n[1]*w0*1.25, b[0], b[1]); g.quadraticCurveTo((a[0]+b[0])/2 - n[0]*w1*1.25, (a[1]+b[1])/2 - n[1]*w1*1.25, a[0] - n[0]*w0, a[1] - n[1]*w0); g.arc(a[0], a[1], w0, d - Math.PI/2, d + Math.PI/2, true); g.fill(); };
const hole = (g, f) => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; };

// Each animal is drawn around its head, in hand sizes, facing right. grow: 0 none, 1 whole. walk: stride phase. ears: finger directions.
const ANIMALS = {
  rabbit(g, { grow: k, ears, walk }) {
    const hop = Math.sin(walk) * .16;
    for (const e of ears) taper(g, [e[0] * .28, -.25], [e[0] * .28 + e[0] * 1.0, -.2 + e[1] * 1.15], .17, .17);
    blob(g, .08, .05, .46, .38, .15); blob(g, .34, .16, .26, .22);
    if (k > 0) { blob(g, -.75 * k, .72 * k, .85 * k, .62 * k, -.25); blob(g, -1.2 * k, .95 * k, .5 * k, .48 * k); blob(g, -1.72 * k, .72 * k, .2 * k, .2 * k);
      blob(g, (-1.05 + hop) * k, 1.38 * k, .46 * k, .13 * k); blob(g, (-.12 - hop) * k, 1.2 * k, .13 * k, .34 * k, hop * 2); }
    hole(g, () => blob(g, .2, -.04, .065, .075));
  },
  fox(g, { grow: k, ears, walk }) {
    const s = Math.sin(walk) * .3;
    ears.forEach((e, i) => taper(g, [i ? .22 : -.22, -.18], [(i ? .22 : -.22) + e[0] * .75, -.15 + e[1] * .85], .2, .2));
    blob(g, 0, 0, .44, .36); taper(g, [.1, .08], [.98, .3], .27, .27); blob(g, .95, .28, .07, .06);
    if (k > 0) { blob(g, -.55 * k, .52 * k, .42 * k, .5 * k, -.6); blob(g, -1.15 * k, .8 * k, .85 * k, .38 * k, -.06);
      const w = Math.sin(walk * .5) * .15; taper(g, [-2.15 * k, (.35 + w) * k], [-3.15 * k, (.0 + w * 2) * k], .3 * k, .3 * k); blob(g, -2.05 * k, (.45 + w * .6) * k, .34 * k, .3 * k); taper(g, [-2.15 * k, (.35 + w) * k], [-1.55 * k, .75 * k], .28 * k, .2 * k);
      for (const [x, d] of [[-.55, s], [-.75, -s], [-1.7, -s], [-1.9, s]]) taper(g, [x * k, .95 * k], [(x + d) * k, 1.62 * k], .13 * k, .13 * k); }
    hole(g, () => { g.beginPath(); g.ellipse(.26, -.03, .09, .045, .3, 0, 7); g.fill(); });
  },
  peacock(g, { grow: k, ears, walk }) {
    // the three raised fingers become the first feathers of the fan
    const a0 = ears.reduce((s, e) => s + Math.atan2(e[1], e[0]), 0) / (ears.length || 1), c = [-.55, .25];
    if (k > 0) { const N = 15; for (let i = 0; i < N; i++) { const a = a0 + (i / (N - 1) - .5) * 2.5 * k + Math.sin(walk + i) * .012, r = (1.5 + 1.0 * k) * (1 - .06 * Math.abs(i - 7) / 7), x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r;
        taper(g, [x, y], c, .17 * k, .05); blob(g, x, y, .25 * k, .19 * k, a); hole(g, () => blob(g, x, y, .11 * k, .085 * k, a)); blob(g, x, y, .05 * k, .04 * k, a); } }
    g.lineWidth = .24; g.lineCap = 'round'; g.beginPath(); g.moveTo(c[0], c[1] + .3); g.quadraticCurveTo(.1, .35, .12, -.25); g.stroke();
    blob(g, .16, -.36, .19, .16); taper(g, [.28, -.36], [.56, -.27], .07, .07);
    for (const d of [-.3, 0, .3]) { g.lineWidth = .03; g.beginPath(); g.moveTo(.12, -.48); g.lineTo(.12 + d * .7, -.8); g.stroke(); blob(g, .12 + d * .7, -.82, .05, .05); }
    if (k > 0) { blob(g, -.5 * k, .5 * k, .58 * k, .42 * k, -.2); g.lineWidth = .055 * k; const s = Math.sin(walk) * .16; for (const x of [-.6, -.35]) { g.beginPath(); g.moveTo(x, .8); g.lineTo(x + (x < -.5 ? s : -s), 1.45); g.lineTo(x + .16 + (x < -.5 ? s : -s), 1.47); g.stroke(); } }
    hole(g, () => blob(g, .2, -.38, .035, .035));
  },
  bird(g, { grow: k, walk, held, span = 1.7 }) {
    const f = Math.sin(walk);
    if (held) g.scale(k * .8, k * .8); // your own hands are the wings
    else for (const m of [-1, 1]) for (let i = 0; i < 6; i++) { const u = i / 5; taper(g, [m * .12, .05 + u * .2], [m * span * (1.25 - u * .62), (-.75 * f - .15) * (1 - u * .55) + u * .75], .22, .16); }
    blob(g, 0, .1, .22, .52); blob(g, .02, -.5, .19, .2); taper(g, [.1, -.52], [.42, -.5], .07, .07);
    for (const m of [-1, 0, 1]) taper(g, [0, .45], [m * .3, 1.15 * k + .2], .1, .1);
    hole(g, () => blob(g, .07, -.55, .035, .035));
  },
};

export class Shadows {
  id = 'shadows'; label = 'Shadows'; hint = 'Hold a sign, then open your hand. ✌️ rabbit  🤘 fox  👌 peacock  👐 bird'; hidesCamera = true;
  constructor() { this.layer = document.createElement('canvas'); this.wall = null; this.reset(); }
  reset() { this.held = new Map(); this.free = []; this.count = 0; }
  update(f, dt, view) {
    const live = new Set();
    const hold = (id, kind, spec) => { live.add(id); let a = this.held.get(id); if (!a || a.kind !== kind) { if (a) this.release(id, view); a = { kind, grow: 0, walk: 0, wait: 0 }; this.held.set(id, a); }
      Object.assign(a, spec); a.wait += dt; const was = a.grow; a.grow = Math.min(1, Math.max(0, a.wait - .25) / .7); a.walk += dt * (kind === 'bird' ? 7 : 1.6); if (was < 1 && a.grow === 1) sound.voice(VOICE[kind]); };
    const [p, q] = f.hands;
    const flat = (h) => h.pose === 'open' && !h.pinch.on;
    const pair = f.hands.length === 2 && flat(p) && flat(q) && Math.hypot(p.palm.x - q.palm.x, p.palm.y - q.palm.y) < (p.size + q.size) * (this.held.has('pair') ? 1.55 : 1.25);
    if (pair) { const s = (p.size + q.size) / 2; hold('pair', 'bird', { x: (p.palm.x + q.palm.x) / 2, y: (p.palm.y + q.palm.y) / 2, s: s * .95, dir: 1, held: true }); }
    else for (const h of f.hands) {
      const kind = SIGNS[h.pose] || (h.lost && this.held.get(h.id)?.kind); if (!kind || kind === 'bird') continue;
      const s = h.size, c = { x: (h.points[5].x + h.points[17].x + h.points[0].x) / 3, y: (h.points[5].y + h.points[17].y + h.points[0].y) / 3 }, dir = h.palm.x < view.aspect / 2 ? 1 : -1;
      const ks = { rabbit: [[5,8],[9,12]], fox: [[5,8],[17,20]], peacock: [[9,12],[13,16],[17,20]] }[kind];
      const ears = ks.map(([a, b]) => [(h.points[b].x - h.points[a].x) / s * dir, (h.points[b].y - h.points[a].y) / s]).sort((a, b) => a[0] - b[0]);
      hold(h.id, kind, { x: c.x, y: c.y, s, dir: this.held.get(h.id)?.dir ?? dir, ears });
    }
    for (const id of [...this.held.keys()]) if (!live.has(id)) this.release(id, view);
    for (const a of this.free) {
      a.age += dt; a.grow = Math.min(1, a.grow + dt * 3); if (a.s > .14) a.s += (.14 - a.s) * Math.min(1, dt * 4); // a hand near the camera should not make a giant
      if (a.kind === 'bird') { a.walk += dt * 13; a.vy = Math.max(-.34, a.vy - dt * .5); a.x += a.vx * dt; a.y += a.vy * dt; a.s *= 1 - dt * .16; continue; }
      const foot = { rabbit: 1.5, fox: 1.62, peacock: 1.47 }[a.kind] * a.s, base = FLOOR - foot;
      a.vy += dt * 2.6; a.y += a.vy * dt; if (a.y > base) { a.y = base; a.vy = 0; a.landed ??= a.age; }
      if (a.landed !== undefined && a.age - a.landed > .35) {
        const v = { rabbit: .42, fox: .5, peacock: .3 }[a.kind]; a.walk += dt * { rabbit: 9, fox: 13, peacock: 9 }[a.kind]; a.x += a.dir * v * dt;
        if (a.kind === 'rabbit' && a.y >= base) a.vy = -.52;
      }
    }
    this.free = this.free.filter((a) => a.x > view.left - a.s * 4 && a.x < view.right + a.s * 4 && a.y > -a.s * 3);
  }
  release(id) { const a = this.held.get(id); this.held.delete(id); if (a.grow < .95) return; this.count++; this.free.push({ ...a, held: false, age: 0, vy: a.kind === 'bird' ? -.1 : 0, vx: (Math.random() < .5 ? -1 : 1) * .22 }); if (this.free.length > 12) this.free.shift(); }
  hand(g, h) { // a flat, soft-edged hand
    const p = h.points, s = h.size, L = (k) => [p[k].x, p[k].y];
    g.lineJoin = g.lineCap = 'round'; g.lineWidth = s * .3; g.beginPath(); g.moveTo(...L(0)); for (const k of [1, 5, 9, 13, 17]) g.lineTo(...L(k)); g.closePath(); g.fill(); g.stroke();
    [[2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]].forEach((f, i) => { g.lineWidth = s * [.27,.25,.26,.25,.21][i]; g.beginPath(); g.moveTo(...L(f[0])); f.slice(1).forEach((k) => g.lineTo(...L(k))); g.stroke(); });
    const dx = p[0].x - p[9].x, dy = p[0].y - p[9].y; g.lineWidth = s * .62; g.beginPath(); g.moveTo(...L(0)); g.lineTo(p[0].x + dx * 3, p[0].y + dy * 3); g.stroke();
  }
  draw(g, view, f) {
    const { W, H } = view, key = `${W}x${H}`;
    if (this.wall?.key !== key) { // plaster lit by one lamp
      const c = this.wall = document.createElement('canvas'); c.key = key; c.width = W; c.height = H; const q = c.getContext('2d');
      const r = q.createRadialGradient(W*.5, H*.46, 0, W*.5, H*.46, Math.hypot(W, H) * .56); r.addColorStop(0, '#ffe3a8'); r.addColorStop(.45, '#f3b565'); r.addColorStop(.75, '#a9602b'); r.addColorStop(1, '#3a1a10'); q.fillStyle = r; q.fillRect(0, 0, W, H);
      let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 2600; i++) { q.globalAlpha = .025 + rnd() * .03; q.fillStyle = rnd() < .5 ? '#fff' : '#51230f'; q.beginPath(); q.ellipse(rnd()*W, rnd()*H, rnd()*W*.018, rnd()*W*.005, rnd()*3, 0, 7); q.fill(); }
      q.globalAlpha = .5; const y = view.y0 + (FLOOR + .01) * view.S, k = q.createLinearGradient(0, y, 0, H); k.addColorStop(0, '#2b110a'); k.addColorStop(1, '#150705'); q.fillStyle = k; q.globalAlpha = .82; q.fillRect(0, y, W, H - y);
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.wall, 0, 0); g.restore();
    const paint = (soft, list, alpha) => { // drawing small and scaling up gives the soft edge of a real shadow
      const l = this.layer, q = l.getContext('2d'); l.width = Math.ceil(W / soft); l.height = Math.ceil(H / soft); q.setTransform(view.S / soft, 0, 0, view.S / soft, view.x0 / soft, view.y0 / soft); q.fillStyle = q.strokeStyle = '#1d0b0a';
      list(q); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.globalAlpha = alpha; g.drawImage(l, 0, 0, l.width * soft, l.height * soft); g.restore();
    };
    const animal = (q, a) => { q.save(); q.translate(a.x, a.y); q.scale(a.s * a.dir, a.s); ANIMALS[a.kind](q, a); q.restore(); };
    paint(2, (q) => this.free.forEach((a) => animal(q, a)), .86);
    paint(4, (q) => { f.hands.forEach((h) => this.hand(q, h)); this.held.forEach((a) => { if (a.grow > 0) animal(q, a); }); }, .8);
  }
}
