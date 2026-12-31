// A pot on a wheel. Hands press the wall in, a pinch pulls it out, and the clay keeps its volume, so squeezing makes it taller.
import * as THREE from 'three';
import { sound } from '../sound.js';
const N = 72, SEG = 72, WALL = .024;
export const GLAZES = [['Raw clay','#b8673f',.62,0],['Celadon','#8fb9a0',.18,1],['Cobalt','#1f3f9c',.14,1],['Tenmoku','#2a1610',.12,1],['Turmeric','#e2a11c',.2,1]];
export class Clay {
  id = 'clay'; label = 'Clay'; hint = 'Press the sides in with open hands. Pinch the wall to pull it out. ✌️ changes the glaze.';
  constructor() {
    this.canvas = document.createElement('canvas'); this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); this.gl.setClearColor(0, 0);
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
    this.scene.add(new THREE.HemisphereLight('#fff1dc', '#3a2418', 1.5)); const k = new THREE.DirectionalLight('#fff3df', 3.4); k.position.set(-2, 2.4, 3); this.scene.add(k); const r = new THREE.DirectionalLight('#8fb7ff', .6); r.position.set(3, 1, -1); this.scene.add(r);
    // a drawn studio for the glaze to reflect: two window lights on a warm room
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#5a4030'; q.fillRect(0, 0, 512, 256); q.fillStyle = '#fff8ea'; q.fillRect(90, 50, 46, 100); q.fillRect(144, 50, 46, 100); q.fillStyle = '#9fc0ff'; q.fillRect(350, 60, 26, 110); q.fillStyle = '#22150e'; q.fillRect(0, 180, 512, 76);
    const tx = new THREE.CanvasTexture(c); tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.PMREMGenerator(this.gl); this.scene.environment = pm.fromEquirectangular(tx).texture; this.scene.environmentIntensity = .7;
    this.mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide });
    this.geo = new THREE.BufferGeometry(); const R = 2 * N + 2; this.R = R;
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(R * (SEG + 1) * 3), 3));
    const ix = []; for (let i = 0; i < R - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } this.geo.setIndex(ix);
    this.pot = new THREE.Mesh(this.geo, this.mat); this.tilt = new THREE.Group(); this.tilt.rotation.x = .24; this.spin = new THREE.Group(); this.spin.add(this.pot); this.tilt.add(this.spin); this.scene.add(this.tilt);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .022, 72), new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: .45, metalness: .5 })); wheel.position.y = -.012; this.spin.add(wheel);
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.33 - i * .035, .0014, 6, 80), new THREE.MeshStandardMaterial({ color: '#8d8780' })); t.rotation.x = Math.PI / 2; this.spin.add(t); }
    this.reset();
  }
  reset() { this.r = Array.from({ length: N }, (_, i) => .165 + .012 * Math.sin(i / N * 3)); this.vol = this.r.reduce((s, r) => s + r * r, 0) * .34; this.h = .34; this.a = 0; this.touch = []; this.glaze(0); this.sign = 0; }
  glaze(i) { this.g = i % GLAZES.length; const [, c, rough, coat] = GLAZES[this.g]; this.mat.color.set(c); this.mat.roughness = rough; this.mat.clearcoat = coat; this.mat.clearcoatRoughness = .08; this.changed?.(); }
  where(view) { return { cx: view.aspect / 2, by: .84 }; }
  update(f, dt, view) {
    const { cx, by } = this.where(view); this.touch = []; this.a += dt * 5.2;
    const push = (y, target, rate, w) => { const c = (by - y) / this.h * (N - 1); for (let i = 0; i < N; i++) { const d = (i - c) * this.h / N / w, k = Math.exp(-d * d) * Math.min(1, dt * rate); this.r[i] += (target - this.r[i]) * k; } };
    const wall = (y) => { const c = (by - y) / this.h * (N - 1); return c < -2 || c > N + 3 ? null : this.r[Math.max(0, Math.min(N - 1, Math.round(c)))]; };
    for (const h of f.hands) {
      if (h.pose === 'peace') { if (h.poseFor > 450 && this.sign !== h.poseAt) { this.sign = h.poseAt; this.glaze(this.g + 1); sound.voice([[520, .05], [780, .08]], 'triangle'); } continue; }
      if (h.pinch.on) { const w = wall(h.pinch.y), d = Math.abs(h.pinch.x - cx); if (w !== null && (h.pull || Math.abs(d - w) < .07)) { h.pull = true; push(h.pinch.y, Math.min(.4, Math.max(.04, d)), 7, .055); this.touch.push({ x: h.pinch.x, y: h.pinch.y }); } continue; }
      h.pull = false; if (h.pose === 'fist') continue;
      const m = Math.sign(h.palm.x - cx); // the parts of this hand that dig into the wall
      for (const k of [4, 8, 12, 16, 20, 6, 10, 14, 18, 5, 17]) { const p = h.points[k], w = wall(p.y), d = (p.x - cx) * m; if (w !== null && d < w && d > -.02) { push(p.y, Math.max(.035, d), 3.2, .05); this.touch.push({ x: cx + m * w, y: p.y }); } }
    }
    for (let n = 0; n < 2; n++) for (let i = 1; i < N - 1; i++) this.r[i] += (this.r[i-1] + this.r[i+1] - 2 * this.r[i]) * .16;
    const want = Math.min(.7, Math.max(.16, this.vol / this.r.reduce((s, r) => s + r * r, 0))); this.h += (want - this.h) * Math.min(1, dt * 6);
  }
  profile() { // outside wall going up, over the rim, inside wall going down, floor
    const p = [[0, 0]]; for (let i = 0; i < N; i++) p.push([this.r[i], i / (N - 1) * this.h]);
    for (let i = N - 1; i >= 0; i--) p.push([Math.max(.012, this.r[i] - WALL), Math.max(WALL, i / (N - 1) * this.h - (i === N - 1 ? -.004 : 0))]); p.push([0, WALL]); return p;
  }
  build(marks = true) {
    const P = this.profile(), a = this.geo.attributes.position.array; let k = 0;
    P.forEach(([r, y], i) => { for (let j = 0; j <= SEG; j++) { const t = j / SEG * Math.PI * 2, m = marks && i > 1 && r > .02 ? 1 + .006 * Math.sin(y * 210 + t) + .004 * Math.sin(t * 2 + y * 9) : 1; a[k++] = Math.cos(t) * r * m; a[k++] = y; a[k++] = Math.sin(t) * r * m; } });
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
    const n = this.geo.attributes.normal; for (let i = 0; i < this.R; i++) { const u = i * (SEG + 1), v = u + SEG, s = [0,1,2].map((c) => n.array[u*3+c] + n.array[v*3+c]), l = Math.hypot(...s) || 1; for (const w of [u, v]) s.forEach((c, q) => { n.array[w*3+q] = c / l; }); }
  }
  draw(g, view) {
    const { W, H, x0, y0, S } = view, { cx, by } = this.where(view); if (this.canvas.width !== W || this.canvas.height !== H) this.gl.setSize(W, H, false);
    Object.assign(this.cam, { left: -x0 / S, right: (W - x0) / S, top: y0 / S, bottom: -(H - y0) / S }); this.cam.updateProjectionMatrix();
    this.build(); this.tilt.position.set(cx, -by, 0); this.spin.rotation.y = this.a; this.gl.render(this.scene, this.cam);
    const s = g.createRadialGradient(cx, by + .06, .05, cx, by + .06, .5); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.save(); g.translate(0, (by + .06) * .7); g.scale(1, .3); g.fillRect(cx - .5, by - .45, 1, 1); g.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.canvas, 0, 0); g.restore();
  }
  front(g) { for (const t of this.touch) { g.fillStyle = 'rgba(255,240,214,.8)'; g.beginPath(); g.arc(t.x, t.y, .006, 0, 7); g.fill(); } }
  /** Binary STL, 100 mm tall, z up, ready for a slicer. */
  stl() {
    this.build(false); const p = this.geo.attributes.position.array, ix = this.geo.index.array, k = 100 / this.h, tris = [];
    const V = (i) => { const j = i % (SEG + 1) === SEG ? i - SEG : i; return [p[j*3] * k, -p[j*3+2] * k, p[j*3+1] * k]; };
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [V(ix[i]), V(ix[i+1]), V(ix[i+2])], u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]), n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]], l = Math.hypot(...n); if (l > 1e-9) tris.push([n.map((v) => v / l), a, b, c]); }
    const d = new DataView(new ArrayBuffer(84 + tris.length * 50)); d.setUint32(80, tris.length, true); let o = 84; for (const t of tris) { for (const v of t) for (const c of v) { d.setFloat32(o, c, true); o += 4; } o += 2; } return d.buffer;
  }
}
