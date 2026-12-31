// fake-hands.js: made-up hands in the same format the camera gives. For tests, demos and films with no webcam.

const LEN = [[.45,.28,.22],[.5,.32,.24],[.45,.3,.23],[.36,.22,.2]];
const MCP = [[-.3,.95],[0,1],[.25,.93],[.46,.8]];
const mix = (a, b, t) => a + (b - a) * t;

/**
 * x, y: where the palm (or the pinch point, with at: 'pinch') sits. s: wrist to middle knuckle.
 * rot: radians, clockwise. thumb: 'left' or 'right'. curl: 0 straight to 1 folded, [thumb, index, middle, ring, pinky].
 * pinch: 0 to 1. splay: finger spread.
 */
export function fakeHand({ x, y, s = .16, rot = 0, thumb = 'left', curl = [0,0,0,0,0], pinch = 0, splay = 1, at = 'palm' }) {
  const L = [[0, 0, 0]];
  const c = curl[0];
  const th = [[-.28,.25,0],[mix(-.55,-.42,c),mix(.5,.52,c),0],[mix(-.76,-.25,c),mix(.76,.72,c),-.12*c],[mix(-.93,.08,c),mix(1.0,.7,c),-.2*c]];
  const thP = [[-.3,.27,0],[-.6,.56,0],[-.72,.92,-.05],[-.66,1.27,-.1]];
  th.forEach((p, i) => L.push(p.map((v, k) => mix(v, thP[i][k], pinch))));
  MCP.forEach(([bx, by], f) => {
    const dir = [-.17, -.02, .13, .3][f] * splay, k = curl[f + 1];
    const pts = [[bx, by, 0]];
    let a = 0, px = bx, py = by, pz = 0;
    LEN[f].forEach((l, i) => {
      a += k * [1.35, 1.75, 1.1][i];
      px += Math.sin(dir) * Math.cos(a) * l; py += Math.cos(dir) * Math.cos(a) * l; pz -= Math.sin(a) * l;
      pts.push([px, py, pz]);
    });
    if (f === 0 && pinch) {
      const P = [[-.3,.95,0],[-.34,1.4,-.08],[-.5,1.5,-.12],[-.62,1.31,-.12]];
      pts.forEach((p, i) => p.forEach((v, j) => { p[j] = mix(v, P[i][j], pinch); }));
    }
    L.push(...pts);
  });
  const m = thumb === 'left' ? 1 : -1, cs = Math.cos(rot), sn = Math.sin(rot);
  const w = L.map(([a, b, z]) => { const u = a * m * s, v = -b * s; return { x: u * cs - v * sn, y: u * sn + v * cs, z: z * s }; });
  const o = at === 'pinch' ? { x: (w[4].x + w[8].x) / 2, y: (w[4].y + w[8].y) / 2 }
    : { x: (w[0].x + w[5].x + w[17].x) / 3, y: (w[0].y + w[5].y + w[17].y) / 3 };
  return { points: w.map((p) => ({ x: p.x - o.x + x, y: p.y - o.y + y, z: p.z })) };
}

export const CURL = {
  open: [0,0,0,0,0], fist: [1,1,1,1,1], peace: [1,0,0,1,1], horns: [1,0,1,1,0], point: [1,0,1,1,1],
};

/** Smooth keyframes: key(t, [[time, value], ...]). Values can be numbers or arrays. */
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) {
    const [ta, a] = ks[i - 1], [tb, b] = ks[i];
    let u = (t - ta) / (tb - ta); u = u * u * (3 - 2 * u);
    return Array.isArray(a) ? a.map((v, k) => mix(v, b[k], u)) : mix(a, b, u);
  }
  return ks[ks.length - 1][1];
}
