import test from 'node:test'; import assert from 'node:assert/strict';
import { Gestures, flick } from '../docs/skill/hand-gestures/hands.js';
import { fakeHand, CURL } from '../docs/skill/hand-gestures/fake-hands.js';
const hold = (specs, ms = 400, g = new Gestures(), t0 = 0) => { let f; const ev = []; for (let t = t0; t <= t0 + ms; t += 33) { f = g.update(specs.map(fakeHand), t); ev.push(...f.events); } return { f, ev, g }; };
for (const [name, curl] of Object.entries(CURL)) for (const rot of [-.6, 0, .6, 2.5]) for (const thumb of ['left', 'right']) for (const s of [.07, .2])
  test(`${name} rot ${rot} thumb ${thumb} size ${s}`, () => assert.equal(hold([{ x: .9, y: .5, rot, thumb, s, curl }]).f.hands[0].pose, name));
test('pinch with other fingers up reads ok', () => { const { f, ev } = hold([{ x: .9, y: .5, pinch: 1 }]); assert.equal(f.hands[0].pose, 'ok'); assert.equal(ev.filter((e) => e.type === 'pinchstart').length, 1); });
test('a fist is not a pinch', () => assert.equal(hold([{ x: .9, y: .5, curl: CURL.fist }]).f.hands[0].pinch.on, false));
test('pinch does not chatter between the two thresholds', () => { const g = new Gestures(); let n = 0; for (let t = 0; t < 2000; t += 33) n += g.update([fakeHand({ x: .9, y: .5, pinch: .9 + .1 * Math.sin(t / 40) })], t).events.filter((e) => e.type.startsWith('pinch')).length; assert.ok(n <= 1, `${n} events`); });
test('hands keep their ids when they swap list order', () => { const a = { x: .4, y: .5 }, b = { x: 1.3, y: .5 }; const { f, g } = hold([a, b]); const id = f.hands.find((h) => h.palm.x < .8).id; const r = hold([b, a], 200, g, 433).f; assert.equal(r.hands.find((h) => h.palm.x < .8).id, id); });
test('one dropped frame does not end a pinch', () => { const { g } = hold([{ x: .9, y: .5, pinch: 1 }]); const r = g.update([], 440); assert.equal(r.events.length, 0); assert.equal(r.hands[0].pinch.on, true); });
test('a hand that leaves lets go of its pinch', () => { const { g } = hold([{ x: .9, y: .5, pinch: 1 }]); const r = g.update([], 900); assert.deepEqual(r.events.map((e) => e.type), ['pinchend', 'leave']); });
test('both fists', () => assert.ok(hold([{ x: .4, y: .5, curl: CURL.fist }, { x: 1.3, y: .5, curl: CURL.fist }], 900).f.bothFists > 600));
test('a flick crosses a line once, a slow drift does not', () => { const A = { x: .4, y: .3 }, B = { x: 1.4, y: .3 }; for (const [v, want] of [[2, true], [.1, false]]) { const g = new Gestures(); let hits = 0; for (let i = 0; i < 200; i++) { const y = .3 + .3 - v * i / 30; if (y < .1) break; const f = g.update([fakeHand({ x: .9, y: y + .25, s: .15 })], i * 33.3); if (flick(f.hands[0], A, B)) hits++; } assert.equal(hits > 0, want, `speed ${v}: ${hits}`); } });
test('one hand reported twice counts once', () => assert.equal(hold([{ x: .9, y: .5 }, { x: .92, y: .51 }]).f.hands.length, 1));
test('a fist with the thumb resting on the index tip is still a fist', () => { // measured on a real photo: gap 0.21, tip at 0.73 of the middle joint
  const h = fakeHand({ x: .9, y: .5, curl: CURL.fist }), w = h.points[0], j = h.points[6], k = .73 * Math.hypot(j.x - w.x, j.y - w.y, j.z - w.z) / Math.hypot(h.points[8].x - w.x, h.points[8].y - w.y, h.points[8].z - w.z);
  for (const c of 'xyz') h.points[8][c] = w[c] + (h.points[8][c] - w[c]) * k; h.points[4] = { ...h.points[8], x: h.points[8].x + .02 };
  const g = new Gestures(); let f; for (let t = 0; t < 400; t += 33) f = g.update([h], t); assert.equal(f.hands[0].pose, 'fist'); });
