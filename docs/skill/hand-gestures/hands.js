// hands.js: webcam hand tracking turned into gestures you can build on.
// Two parts. Tracker needs a browser and a camera. Gestures is plain maths: feed it points from
// anywhere (the camera, a recording, fake-hands.js) and it works the same, in Node too.
//
// Stage units: y runs 0 (top) to 1 (bottom), x runs 0 to `aspect`, already mirrored like a mirror.
// One unit is the same length both ways, so distances and circles behave.

export const MEDIAPIPE = '1.5.0';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE}`;
const MODELS = 'https://storage.googleapis.com/mediapipe-models';

export const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
export const TIPS = [4, 8, 12, 16, 20];

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

// ---------------------------------------------------------------- camera side

export class Tracker {
  /** opts: { hands: 2, face: false } */
  static async create({ hands = 2, face = false } = {}) {
    const mp = await import(/* @vite-ignore */ `${CDN}/vision_bundle.mjs`);
    const files = await mp.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
    const make = async (Task, model, extra) => {
      const opts = (delegate) => ({ baseOptions: { modelAssetPath: `${MODELS}/${model}`, delegate }, runningMode: 'VIDEO', ...extra });
      try { return await Task.createFromOptions(files, opts('GPU')); }
      catch { return Task.createFromOptions(files, opts('CPU')); }
    };
    const t = new Tracker();
    [t.hand, t.face] = await Promise.all([
      make(mp.HandLandmarker, 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        { numHands: hands, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }),
      face ? make(mp.FaceLandmarker, 'face_landmarker/face_landmarker/float16/1/face_landmarker.task', { numFaces: 1 }) : null,
    ]);
    t.last = -1; t.n = 0; t.faceOut = null;
    return t;
  }

  /** Returns null when the video has no new frame. wantFace: skip the face model when you do not need it. */
  read(video, now, wantFace = true) {
    if (video.readyState < 2 || video.currentTime === this.last) return null;
    this.last = video.currentTime;
    const aspect = video.videoWidth / video.videoHeight;
    const conv = (p) => ({ x: (1 - p.x) * aspect, y: p.y, z: p.z * aspect });
    const h = this.hand.detectForVideo(video, now);
    const hands = h.landmarks.map((lm) => ({ points: lm.map(conv) }));
    if (this.face && wantFace) {
      if (this.n++ % 2 === 0) {
        const f = this.face.detectForVideo(video, now).faceLandmarks[0];
        this.faceOut = f ? f.map(conv) : null;
      }
    } else this.faceOut = null;
    return { hands, face: this.faceOut, aspect };
  }
}

/** Ask for the front camera. Throws with .name NotAllowedError or NotFoundError. */
export async function openCamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  await video.play();
  return () => { stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
}

/** Head position and rotation from face landmarks, for hanging things on a head. */
export function headPose(f) {
  if (!f) return null;
  const v = (a, b) => [f[a].x - f[b].x, -(f[a].y - f[b].y), -(f[a].z - f[b].z)];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((k) => k / l); };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const side = v(234, 454), tall = v(10, 152);
  const X = norm(side), Z = norm(cross(X, norm(tall))), Y = cross(Z, X);
  return { x: (f[234].x + f[454].x) / 2, y: (f[234].y + f[454].y) / 2,
    width: Math.hypot(...side), height: Math.hypot(...tall),
    jaw: Math.min(1, d3(f[13], f[14]) / Math.hypot(...tall) / 0.28), X, Y, Z };
}

// ---------------------------------------------------------------- gesture side

// One Euro filter: steady when the hand is still, quick when it moves.
class Euro {
  constructor(min = 1.6, beta = 14) { this.min = min; this.beta = beta; this.v = null; this.dv = 0; }
  next(x, dt) {
    if (this.v === null) { this.v = x; return x; }
    const a = (fc) => { const r = 2 * Math.PI * fc * dt; return r / (r + 1); };
    this.dv += a(1) * ((x - this.v) / dt - this.dv);
    this.v += a(this.min + this.beta * Math.abs(this.dv)) * (x - this.v);
    return this.v;
  }
}

/** Shape facts about one hand from 21 points. Works at any size and angle. */
export function readShape(p) {
  const size = Math.max(d3(p[0], p[9]), d3(p[5], p[17]) * 1.25, 1e-4);
  const up = [5, 9, 13, 17].map((b) => {
    const path = d3(p[b], p[b+1]) + d3(p[b+1], p[b+2]) + d3(p[b+2], p[b+3]);
    return d3(p[b], p[b+3]) / path > 0.86 && d3(p[b+3], p[0]) > d3(p[b+1], p[0]);
  });
  const thumb = d3(p[4], p[5]) / size > 0.5 && d3(p[4], p[9]) > d3(p[3], p[9]);
  const gap = d3(p[4], p[8]) / size;
  // In a fist the thumb also rests on the index tip, but the tip is folded back below its middle joint.
  const reach = d3(p[8], p[0]) / d3(p[6], p[0]);
  return { size, up: [thumb, ...up], gap, reach };
}

function nameShape(s, pinched) {
  const [, i, m, r, k] = s.up;
  if (pinched) return m && r && k ? 'ok' : 'pinch';
  if (i && m && r && k) return 'open';
  if (i && k && !m && !r) return 'horns';
  if (i && m && !r && !k) return 'peace';
  if (i && !m && !r && !k) return 'point';
  if (!i && !m && !r && !k) return 'fist';
  return 'other';
}

export class Gestures {
  constructor(opts = {}) {
    this.o = { pinchOn: 0.3, pinchOff: 0.45, settle: 110, grace: 220, ...opts };
    this.hands = []; this.nextId = 1; this.t = null;
  }

  /**
   * raw: [{ points: 21 x {x,y,z} }] in stage units. now: milliseconds.
   * Returns { hands, events, bothFists }. Each hand has id, points, prev (last frame), palm, size, side,
   * pose, poseFor (ms held), fingers [thumb..pinky], pinch { on, x, y, gap }, lost.
   * events: { type: 'pinchstart'|'pinchend'|'pose'|'appear'|'leave', hand, ... }
   */
  update(raw, now) {
    const dt = this.t === null ? 1 / 30 : Math.min(0.1, Math.max(0.004, (now - this.t) / 1000));
    this.t = now;
    const events = [];
    const centre = (p) => ({ x: (p[0].x + p[5].x + p[17].x) / 3, y: (p[0].y + p[5].y + p[17].y) / 3 });

    // The model sometimes reports one real hand twice. Keep the first.
    raw = raw.filter((r, i) => !raw.slice(0, i).some((o) => d2(centre(o.points), centre(r.points)) < readShape(r.points).size * 0.4));

    // Match new hands to known ones by distance, nearest pair first. Left/right labels flip too often to trust.
    const pairs = [];
    raw.forEach((r, i) => this.hands.forEach((h, j) => pairs.push([d2(centre(r.points), h.palm), i, j])));
    pairs.sort((a, b) => a[0] - b[0]);
    const usedR = new Set(), usedH = new Set(), match = new Map();
    for (const [d, i, j] of pairs) if (d < 0.45 && !usedR.has(i) && !usedH.has(j)) { usedR.add(i); usedH.add(j); match.set(i, this.hands[j]); }

    const seen = new Set();
    raw.forEach((r, i) => {
      let h = match.get(i);
      if (!h) {
        h = { id: this.nextId++, f: r.points.map(() => [new Euro(), new Euro(), new Euro(1, 4)]), points: null,
          pose: 'other', poseFor: 0, cand: 'other', candAt: now, poseAt: now, pinch: { on: false, x: 0, y: 0, gap: 1 } };
        this.hands.push(h); events.push({ type: 'appear', hand: h });
      }
      seen.add(h);
      h.prev = h.points;
      h.points = r.points.map((p, k) => ({ x: h.f[k][0].next(p.x, dt), y: h.f[k][1].next(p.y, dt), z: h.f[k][2].next(p.z || 0, dt) }));
      h.prev = h.prev || h.points;
      h.palm = centre(h.points); h.seenAt = now; h.lost = false; h.dt = dt;
      const s = readShape(h.points);
      h.size = s.size; h.fingers = s.up;

      const P = h.pinch, was = P.on;
      P.gap = s.gap;
      P.on = was ? s.gap < this.o.pinchOff && s.reach > 0.78 : s.gap < this.o.pinchOn && s.reach > 0.86;
      P.x = (h.points[4].x + h.points[8].x) / 2; P.y = (h.points[4].y + h.points[8].y) / 2;
      if (P.on && !was) events.push({ type: 'pinchstart', hand: h, x: P.x, y: P.y });
      if (!P.on && was) events.push({ type: 'pinchend', hand: h, x: P.x, y: P.y });

      const c = nameShape(s, P.on);
      if (c !== h.cand) { h.cand = c; h.candAt = now; }
      if (h.cand !== h.pose && now - h.candAt >= this.o.settle) {
        events.push({ type: 'pose', hand: h, from: h.pose, to: h.cand });
        h.pose = h.cand; h.poseAt = h.candAt;
      }
      h.poseFor = now - h.poseAt;
    });

    // A hand that vanishes for a few frames is usually still there, so hold it briefly.
    this.hands = this.hands.filter((h) => {
      if (seen.has(h)) return true;
      h.prev = h.points; h.lost = true;
      if (now - h.seenAt < this.o.grace) return true;
      if (h.pinch.on) { h.pinch.on = false; events.push({ type: 'pinchend', hand: h, x: h.pinch.x, y: h.pinch.y }); }
      events.push({ type: 'leave', hand: h });
      return false;
    });
    const byX = [...this.hands].sort((a, b) => a.palm.x - b.palm.x);
    byX.forEach((h, i) => { h.side = byX.length > 1 ? (i ? 'right' : 'left') : (h.side || 'right'); });
    const fists = this.hands.length === 2 && this.hands.every((h) => h.pose === 'fist') ? Math.min(...this.hands.map((h) => h.poseFor)) : 0;
    return { hands: this.hands, events, bothFists: fists };
  }
}

/** Did any fingertip cross the line a-b since the last frame? Returns { at (0..1 along the line), speed, finger } or null. */
export function flick(hand, a, b, minSpeed = 0.5) {
  if (hand.pinch.on || hand.lost) return null;
  let best = null;
  for (const k of [8, 12, 16, 20]) {
    const p = hand.prev[k], q = hand.points[k];
    const rx = q.x - p.x, ry = q.y - p.y, sx = b.x - a.x, sy = b.y - a.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / den, u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / den;
    if (t < 0 || t > 1 || u < 0.02 || u > 0.98) continue;
    const speed = Math.hypot(rx, ry) / (hand.dt || 1 / 30);
    if (speed >= minSpeed && (!best || speed > best.speed)) best = { at: u, speed, finger: k };
  }
  return best;
}
