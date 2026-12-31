import { Tracker, Gestures, openCamera, headPose, BONES } from './skill/hand-gestures/hands.js';
import { fakeHand, CURL } from './skill/hand-gestures/fake-hands.js';
import { demo, length, drawSitter, drawSkin, ASPECT } from './demo.js';
import { Bones } from './bones.js'; import { sound } from './sound.js';
import { Strings, SCALES } from './modes/strings.js'; import { Xray } from './modes/xray.js'; import { Shadows } from './modes/shadows.js'; import { Clay, GLAZES } from './modes/clay.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), g = stage.getContext('2d'), video = $('#cam');
const Q = new URLSearchParams(location.search), manual = Q.has('manual');
const bones = new Bones(), modes = [new Strings(), new Xray(bones), new Shadows(), new Clay()];
let mode = modes[0], gest = new Gestures(), tracker = null, stopCam = null, source = 'demo', clock = 0, last = 0, lines = true, fistDone = false, lastFrame = { hands: [], events: [], bothFists: 0, head: null }, lastVideo = 0;

function view() {
  const dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(dpr, 1600 / innerWidth), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k);
  if (stage.width !== W || stage.height !== H) { stage.width = W; stage.height = H; }
  const aspect = source === 'camera' && video.videoWidth ? video.videoWidth / video.videoHeight : ASPECT;
  const S = source === 'camera' ? Math.max(W / aspect, H) : Math.max(Math.min(H, W / 1.3), W / aspect), x0 = (W - aspect * S) / 2 + (W > H && !document.body.classList.contains('live') ? W * .2 : 0), y0 = (H - S) / 2;
  return { W, H, S, x0, y0, aspect, left: -x0 / S, right: (W - x0) / S, top: -y0 / S, bottom: (H - y0) / S, text };
}
function text(q, s, x, y, size, color, align = 'left') { q.save(); q.translate(x, y); q.scale(size / 100, size / 100); q.font = '700 100px "Schibsted Grotesk",sans-serif'; q.textAlign = align; q.fillStyle = color; q.fillText(s, 0, 0); q.restore(); }

function step(now) {
  const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; clock += dt;
  const v = view(); let d = null, f;
  if (source === 'camera') {
    const r = tracker.read(video, now, !!mode.wantsFace);
    if (r) { f = { ...gest.update(r.hands, now), head: headPose(r.face) }; lastVideo = now; }
    else f = { ...lastFrame, events: [], hands: lastFrame.hands };
    if (!r) f.hands.forEach((h) => { h.prev = h.points; }); // no new picture, so no movement
  } else {
    if (clock >= length(mode.id)) { clock = 0; if (!manual || Q.has('loop')) restart(); if (!document.body.classList.contains('live') && !manual) pick(modes[(modes.indexOf(mode) + 1) % 4]); }
    d = demo(mode.id, clock); f = { ...gest.update(d.hands, now), head: d.head };
  }
  lastFrame = f;
  if (f.bothFists > 1100 && !fistDone) { fistDone = true; mode.reset(); sound.shutter(); } if (!f.bothFists) fistDone = false;
  mode.update(f, dt, v);

  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, v.W, v.H); g.setTransform(v.S, 0, 0, v.S, v.x0, v.y0);
  if (!mode.hidesCamera) {
    if (source === 'camera') { g.save(); g.translate(v.aspect, 0); g.scale(-1, 1); g.drawImage(video, 0, 0, v.aspect, 1); g.restore(); g.fillStyle = 'rgba(14,8,20,.28)'; g.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top); }
    else drawSitter(g, v, d, mode.id);
  }
  if (source === 'demo' && mode.id === 'xray') f.hands.forEach((h) => drawSkin(g, h));
  mode.draw(g, v, f);
  if (source === 'demo' && (mode.id === 'strings' || mode.id === 'clay')) f.hands.forEach((h) => drawSkin(g, h));
  if (lines && !mode.hidesCamera) f.hands.forEach((h) => marks(h, mode.id === 'xray'));
  mode.front?.(g);
  if (f.bothFists > 250 && !fistDone) { const a = Math.min(1, (f.bothFists - 250) / 850), x = (f.hands[0].palm.x + f.hands[1].palm.x) / 2, y = (f.hands[0].palm.y + f.hands[1].palm.y) / 2; g.lineWidth = .014; g.lineCap = 'round'; g.strokeStyle = '#ffd84d'; g.beginPath(); g.arc(x, y, .05, -1.57, -1.57 + a * 6.283); g.stroke(); text(g, 'Start over', x, y + .1, .032, '#ffd84d', 'center'); }
}
function marks(h, faint) {
  const p = h.points; g.lineCap = 'round'; g.globalAlpha = faint ? .22 : .7; g.strokeStyle = '#fff3d6'; g.lineWidth = .0022; g.beginPath(); for (const [a, b] of BONES) { g.moveTo(p[a].x, p[a].y); g.lineTo(p[b].x, p[b].y); } g.stroke();
  g.globalAlpha = 1; const r = h.pinch.on ? .013 : .0045; g.fillStyle = h.pinch.on ? '#ff5b3a' : '#ffd84d'; if (h.pinch.on) { g.beginPath(); g.arc(h.pinch.x, h.pinch.y, r, 0, 7); g.fill(); } else for (const k of [4, 8, 12, 16, 20]) { g.beginPath(); g.arc(p[k].x, p[k].y, r, 0, 7); g.fill(); }
}
function restart() { modes.forEach((m) => m === mode && m.reset()); gest = new Gestures(); clock = 0; }
function pick(m) { mode = m; if (source === 'demo') restart(); $('#hint').textContent = m.hint; document.querySelectorAll('nav button').forEach((b, i) => b.setAttribute('aria-pressed', modes[i] === m)); tools(); }
function tools() {
  const t = $('#tools'); t.replaceChildren(); const B = (label, fn, on) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { fn(b); tools(); }; if (on) b.className = 'on'; t.append(b); return b; };
  if (mode.id === 'strings') { const s = document.createElement('select'); s.setAttribute('aria-label', 'Scale'); Object.keys(SCALES).forEach((k) => s.add(new Option(k, k, false, k === mode.scale))); s.onchange = () => mode.setScale(s.value); t.append(s); }
  if (mode.id === 'xray') B('X-ray everything', () => { mode.all = !mode.all; }, mode.all);
  if (mode.id === 'clay') { B(`Glaze: ${GLAZES[mode.g][0]}`, () => mode.glaze(mode.g + 1)); B('Save for 3D print', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([mode.stl()], { type: 'model/stl' })); a.download = 'pot.stl'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }
  B('Start over', () => mode.reset()); B(sound.on ? 'Sound on' : 'Sound off', () => sound.toggle()); B(source === 'camera' ? 'Stop camera' : 'Use my camera', () => source === 'camera' ? toDemo() : toCamera());
}
function glyph(m) { // each button shows the hand sign it wants
  const c = document.createElement('canvas'); c.width = c.height = 156; const q = c.getContext('2d'); q.scale(156, 156); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = 'currentColor';
  const H = { strings: { pinch: 1, rot: -.2 }, xray: { rot: 0 }, shadows: { curl: CURL.peace }, clay: { rot: -.5, curl: [0,.3,.3,.3,.3] } }[m.id], p = fakeHand({ x: .52, y: .62, s: .3, ...H }).points;
  c.paint = (col) => { q.clearRect(0, 0, 1, 1); q.strokeStyle = col; q.lineWidth = .055; for (const [a, b] of BONES) { q.beginPath(); q.moveTo(p[a].x, p[a].y); q.lineTo(p[b].x, p[b].y); q.stroke(); } }; c.paint('#ff5b3a'); return c;
}
modes.forEach((m, i) => { const b = document.createElement('button'); b.append(glyph(m), m.label); b.title = `${m.label} (key ${i + 1})`; b.onclick = () => pick(m); $('nav').append(b); });

function toDemo() { stopCam?.(); stopCam = null; source = 'demo'; lastFrame = { hands: [], events: [], bothFists: 0, head: null }; document.body.classList.add('live'); pick(mode); }
async function toCamera() {
  const note = $('#note'), say = (s) => { note.textContent = s; $('#hint').textContent = s; }; sound.start();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
    say('Asking for the camera'); stopCam = await openCamera(video);
    if (!tracker) { say('Loading the hand tracker, about 20 MB the first time'); tracker = await Tracker.create({ hands: 2, face: true }); }
    modes.forEach((m) => m.reset()); gest = new Gestures(); source = 'camera'; document.body.classList.add('live'); pick(mode);
  } catch (e) {
    stopCam?.(); stopCam = null; console.warn(e);
    say({ NotAllowedError: 'The camera is blocked. Allow it in the address bar, then press the button again.', NotFoundError: 'No camera found on this device. You can still watch the demo.', NotReadableError: 'Another app is using the camera. Close it and try again.' }[e.name] || 'The hand tracker did not load. Check your connection and try again.');
  }
}
$('#go').onclick = toCamera; $('#watch').onclick = () => { sound.start(); toDemo(); };
addEventListener('keydown', (e) => { if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey) return; if (modes[e.key - 1]) pick(modes[e.key - 1]); if (e.key === 'l') lines = !lines; if (e.key === 'c') mode.reset(); });
modes[3].changed = () => mode.id === 'clay' && tools();
pick(mode); await bones.ready;
window.__bh = { step, modes, pick: (i) => pick(modes[i]), live: () => document.body.classList.add('live'), get frame() { return lastFrame; }, get source() { return source; }, set lines(v) { lines = v; }, toCamera, hands: () => lastFrame.hands.map((h) => h.pose) };
if (!manual) { const loop = (t) => { step(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
