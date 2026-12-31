// The no-camera demo. Made-up hands go through the same gesture engine as real ones; nothing on screen is faked past that point.
import { fakeHand, CURL, key } from './skill/hand-gestures/fake-hands.js';
export const ASPECT = 16 / 9;
const L = (o) => fakeHand({ thumb: 'right', s: .145, ...o }), R = (o) => fakeHand({ thumb: 'left', s: .145, ...o });
const headAt = (yaw, roll, jaw) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(roll), b = Math.sin(roll), rot = ([x, y, z]) => [x*a - y*b, x*b + y*a, z];
  return { x: .889, y: .43, width: .25, height: .31, jaw, yaw, roll, X: rot([c, 0, -s]), Y: rot([0, 1, 0]), Z: rot([s, 0, c]) }; };

const S = {
  strings: { len: 12, at(t) {
    const pulls = [[.3, .20, .34, 1.44], [2.5, .37, .47, 1.31], [4.7, .54, .60, 1.18]], hands = [];
    const px = [], py = [], qx = [], pp = [];
    pulls.forEach(([s, y, l, r]) => { px.push([s, .83], [s + 1.1, l], [s + 1.5, l]); qx.push([s, .95], [s + 1.1, r], [s + 1.5, r]); py.push([s, y], [s + 1.5, y]); pp.push([s - .35, 0], [s - .1, 1], [s + 1.25, 1], [s + 1.45, 0]); });
    if (t < 6.7) hands.push(L({ x: key(t, px), y: key(t, py), pinch: key(t, pp), at: 'pinch', rot: .25 }));
    const out = [[6.2, 1.18], [6.8, 1.05]], sweep = [[6.2, .54], [6.8, .92], [7.2, .30], [7.6, .32], [7.95, .92], [8.3, .90], [8.65, .30], [9, .32], [9.3, .92], [9.6, .9], [9.95, .3], [10.4, .32], [10.75, .92], [12, 1.0]];
    hands.push(R(t < 6.2 ? { x: key(t, qx), y: key(t, py), pinch: key(t, pp), at: 'pinch', rot: -.25 } : { x: key(t, [...out, [9, .86], [10.7, 1.0]]), y: key(t, sweep), rot: -.35, at: t < 6.2 ? 'pinch' : 'palm' }));
    return { hands, head: headAt(Math.sin(t * .7) * .18, Math.sin(t * .9) * .05, 0) };
  } },
  xray: { len: 13, at(t) {
    const hands = [R({ x: key(t, [[.2, .70], [.6, .70], [2, 1.09], [2.3, 1.09], [3.3, 1.42], [8.2, 1.42], [9, 1.02], [9.5, 1.02], [10.6, 1.02], [11.6, 1.02], [12.4, 1.42]]), y: key(t, [[.2, .11], [.6, .11], [2, .76], [2.3, .76], [3.3, .66], [8.2, .62], [9, .62], [9.5, .62], [10.6, .80], [11.6, .60], [12.4, .62]]), pinch: key(t, [[.2, 0], [.55, 1], [2.05, 1], [2.3, 0], [8.8, 0], [9.2, 1], [11.6, 1], [11.9, 0]]), at: 'pinch', rot: -.15 })];
    if (t > 2.4) hands.push(L({ s: .16, x: key(t, [[2.4, .1], [3, .15], [4.2, .60], [4.6, .60], [5.4, .37], [13, .37]]), y: key(t, [[2.4, .5], [3, .30], [4.2, .90], [4.6, .90], [5.4, .60], [13, .60]]), pinch: key(t, [[2.7, 0], [3, 1], [4.25, 1], [4.5, 0]]), at: t < 5 ? 'pinch' : 'pinch',
      rot: .12 + (t > 5.4 ? Math.sin((t - 5.4) * 2.2) * .22 : 0), curl: t > 6 ? [0, .5 - .5 * Math.cos((t - 6) * 2.4), .5 - .5 * Math.cos((t - 6.25) * 2.4), .5 - .5 * Math.cos((t - 6.5) * 2.4), .5 - .5 * Math.cos((t - 6.75) * 2.4)].map((v, i) => t < 6 + i * .25 ? 0 : v) : CURL.open }));
    return { hands, head: headAt(Math.sin(t * .8) * .55, Math.sin(t * .6) * .07, Math.max(0, Math.sin(t * 5)) * (t > 6 ? .45 : .12)) };
  } },
  shadows: { len: 17, at(t) {
    const seg = (a, b) => t >= a && t < b, u = (a) => t - a;
    if (seg(.2, 4)) return { hands: [R({ s: .13, x: key(t, [[.2, .5], [1, .74]]), y: key(t, [[.2, 1.2], [1, .52], [3.2, .52], [4, 1.2]]), rot: .08 + Math.sin(t * 3) * .07, curl: key(t, [[.5, CURL.open], [.9, CURL.peace], [2.9, CURL.peace], [3.1, CURL.open]]) })] };
    if (seg(4.2, 8)) return { hands: [L({ s: .13, x: 1.12, y: key(t, [[4.2, 1.2], [5, .5], [7.2, .5], [8, 1.2]]), rot: -.1 + Math.sin(t * 3) * .06, curl: key(t, [[4.5, CURL.open], [4.9, CURL.horns], [6.9, CURL.horns], [7.1, CURL.open]]) })] };
    if (seg(8.2, 12)) return { hands: [R({ s: .125, x: .8, y: key(t, [[8.2, 1.2], [9, .56], [11.2, .56], [12, 1.2]]), rot: -.35 + Math.sin(t * 2) * .05, pinch: key(t, [[8.6, 0], [9, 1], [11, 1], [11.25, 0]]) })] };
    if (seg(12.2, 16.6)) { const f = Math.sin(u(12.2) * 5) * .16, d = key(t, [[12.2, .5], [13, .13], [14.7, .13], [15.3, .55], [16.5, 1]]), y = key(t, [[12.2, 1.1], [13, .5], [15, .5], [16.5, 1.2]]);
      return { hands: [L({ s: .13, x: .889 - d, y, rot: -.95 + f }), R({ s: .13, x: .889 + d, y, rot: .95 - f })].map((h, i) => h) }; }
    return { hands: [] };
  } },
  clay: { len: 15, at(t) {
    if (t > 11.2) return { hands: [R({ x: 1.36, y: key(t, [[11.2, 1.2], [11.8, .5], [14.4, .5], [15, 1.2]]), curl: t > 12.9 && t < 13.3 ? CURL.open : CURL.peace })] };
    const pinch = key(t, [[6.7, 0], [7.1, 1], [9.9, 1], [10.2, 0]]);
    const d = key(t, [[.2, .62], [1.2, .29], [2.4, .235], [4, .20], [5.4, .215], [6.2, .33], [6.8, .13], [7.2, .13], [8.6, .24], [9.9, .27], [10.3, .4], [11.2, .9]]), y = key(t, [[.2, .7], [1.2, .72], [2.4, .66], [4, .52], [5.4, .40], [6.4, .36], [7.2, .335], [9.9, .33], [11.2, .5]]);
    return { hands: [L({ x: .889 - d, y, rot: .5, pinch, at: t > 6.2 ? 'pinch' : 'palm', curl: [0, .12, .12, .12, .12] }), R({ x: .889 + d, y, rot: -.5, pinch, at: t > 6.2 ? 'pinch' : 'palm', curl: [0, .12, .12, .12, .12] })] };
  } },
};
export const length = (id) => S[id].len;
export const demo = (id, t) => ({ head: null, ...S[id].at(t % S[id].len) });

// A paper-cut sitter, so there is something to look at and through.
export function drawSitter(g, view, d, id) {
  const { left, right, top, bottom } = view, cx = ASPECT / 2;
  const r = g.createRadialGradient(cx, .42, .1, cx, .42, 1.15); const C = { strings: ['#1f6f6a', '#0d3438'], xray: ['#7a4a58', '#2a1a2b'], clay: ['#6d7a5a', '#262c20'], shadows: ['#000', '#000'] }[id]; r.addColorStop(0, C[0]); r.addColorStop(1, C[1]); g.fillStyle = r; g.fillRect(left, top, right - left, bottom - top);
  if (d.head) { const h = d.head, w = h.width, sx = h.yaw * .05;
    g.fillStyle = '#e9b13b'; g.beginPath(); g.moveTo(cx - .47, bottom); g.bezierCurveTo(cx - .46, .84, cx - .32, .80, cx - .1, .755); g.lineTo(cx + .1, .755); g.bezierCurveTo(cx + .32, .80, cx + .46, .84, cx + .47, bottom); g.fill();
    g.fillStyle = '#a8623f'; g.beginPath(); g.moveTo(cx - .066, .6); g.lineTo(cx - .085, .775); g.quadraticCurveTo(cx, .85, cx + .085, .775); g.lineTo(cx + .066, .6); g.fill();
    g.save(); g.translate(h.x, h.y); g.rotate(-h.roll); g.scale(w, w);
    g.fillStyle = '#1b1420'; g.beginPath(); g.ellipse(-sx * 1.5, -.42, .60, .60, 0, 0, 7); g.fill();
    g.fillStyle = '#c77b50'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * .5 - sx * 2, .03, .075, .13, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(-.5, -.3); g.bezierCurveTo(-.5, -.85, .5, -.85, .5, -.3); g.bezierCurveTo(.51, .3, .3, .74 + h.jaw * .1, 0, .76 + h.jaw * .12); g.bezierCurveTo(-.3, .74 + h.jaw * .1, -.51, .3, -.5, -.3); g.fill();
    g.fillStyle = '#1b1420'; g.beginPath(); g.moveTo(-.54, -.1); g.bezierCurveTo(-.62, -1.05, .62, -1.05, .54, -.1); g.bezierCurveTo(.5, -.42, .34, -.52, .05 + sx * 4, -.50); g.bezierCurveTo(-.2, -.5, -.46, -.42, -.54, -.1); g.fill();
    const ox = h.yaw * .3; g.strokeStyle = '#1b1420'; g.lineCap = 'round'; g.lineWidth = .035; for (const m of [-1, 1]) { g.beginPath(); g.arc(ox + m * .19, -.02, .075, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.fillStyle = '#1b1420'; g.beginPath(); g.arc(ox + m * .19, -.02, .034, 0, 7); g.fill(); g.beginPath(); g.moveTo(ox + m * .11, -.19); g.quadraticCurveTo(ox + m * .19, -.235, ox + m * .28, -.185); g.stroke(); }
    g.strokeStyle = '#8f4f33'; g.lineWidth = .03; g.beginPath(); g.moveTo(ox * 1.25, -.02); g.lineTo(ox * 1.25 + .045, .2); g.lineTo(ox * 1.25 - .02, .215); g.stroke(); g.fillStyle = '#5a1f26'; g.beginPath(); g.ellipse(ox, .42, .13, .022 + h.jaw * .13, 0, 0, 7); g.fill(); g.restore(); }
}
export function drawSkin(g, hand) {
  const p = hand.points, s = hand.size; g.lineJoin = g.lineCap = 'round';
  const pass = (c, e) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = s * (.3 + e); g.beginPath(); g.moveTo(p[0].x, p[0].y); for (const k of [1, 5, 9, 13, 17]) g.lineTo(p[k].x, p[k].y); g.closePath(); g.fill(); g.stroke();
    const dx = p[0].x - p[9].x, dy = p[0].y - p[9].y; g.lineWidth = s * (.6 + e); g.beginPath(); g.moveTo(p[0].x, p[0].y); g.lineTo(p[0].x + dx * 1.2, p[0].y + dy * 1.2); g.stroke();
    if (!e) { g.strokeStyle = '#e9b13b'; g.lineWidth = s * .85; g.beginPath(); g.moveTo(p[0].x + dx * 1.25, p[0].y + dy * 1.25); g.lineTo(p[0].x + dx * 6, p[0].y + dy * 6); g.stroke(); g.strokeStyle = c; }
    [[2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]].forEach((f, i) => { g.lineWidth = s * ([.27,.25,.26,.25,.21][i] + e); g.beginPath(); g.moveTo(p[f[0]].x, p[f[0]].y); f.slice(1).forEach((k) => g.lineTo(p[k].x, p[k].y)); g.stroke(); }); };
  pass('#8f4f33', .05); pass('#cf8558', 0);
}
