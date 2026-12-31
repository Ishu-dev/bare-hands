---
name: hand-gestures
description: Add webcam hand control to a browser project. Copies a tested gesture engine (pinch, drag, flick, open, fist, peace, horns, point, ok, both fists, two-hand moves, head pose) on top of MediaPipe, plus made-up hands for testing and demos without a camera. Use when Ishu wants hand tracking, gesture control, air drawing, a touch-free screen, a webcam game or toy, or something hung on a face or hand.
---

# Hand gestures for the browser

Worked example with four modes: https://github.com/Ishu-dev/bare-hands (local: `~/Documents/Bare_Hands`).

## Steps
1. Copy `hands.js` into the project. Copy `fake-hands.js` too, for tests and a no-camera demo. No build step or npm install; MediaPipe loads from a CDN.
2. Open `starter.html` through a local server for the smallest working page: pinch a block and move it.
3. Loop: `raw = tracker.read(video, now, wantFace)`, skip if null, then `frame = gestures.update(raw.hands, now)`.
4. Write the effect against `frame`, never against raw landmarks.
5. Build it with fake hands first, then try the real tracker, then a real person.

## What a frame holds
- `hands[]`: `id`, `points` (21), `prev` (last frame), `palm`, `size`, `side`, `pose`, `poseFor` (ms held), `fingers` (thumb to pinky), `pinch {on,x,y,gap}`, `lost`.
- `pose`: open, fist, peace, horns, point, ok (pinch with the other three up), pinch, other.
- `events[]`: `pinchstart`, `pinchend`, `pose`, `appear`, `leave`.
- `bothFists`: ms held. Good for "start over", since nobody does it by accident.
- `flick(hand, a, b)`: did a fingertip cross this line, how fast, and where along it.
- `headPose(raw.face)`: position, size, three axes and jaw opening. Needs `Tracker.create({ face: true })`.

## Units
y is 0 at the top and 1 at the bottom, x is 0 to the aspect ratio, already mirrored. Draw with `ctx.setTransform(H,0,0,H,0,0)` and mirror only the video. Compare distances to `hand.size`, so it works near and far.

## Which gesture for which job
- Grab, drag, draw: pinch. It has a clear start and end.
- Hit, pluck, slice: `flick`.
- Pick one of a few: a held pose. Wait about 300 ms and show that it is filling up.
- Size or stretch: two pinches.
- Avoid gestures that people do while resting, such as an open hand, for anything that cannot be undone.

## Traps found on real footage
- In a fist the thumb rests on the index tip, so distance alone reads it as a pinch. The engine also checks that the index is not folded.
- The model sometimes reports one hand twice. The engine drops the copy.
- Left and right labels flip, so hands are matched by position and keep an `id`.
- A hand drops out for a few frames when it moves fast. The engine holds it for 220 ms.
- `tracker.read` returns null between camera frames. Set `h.prev = h.points` then, or one flick fires twice.
- Lines drawn thickly over a hand in recorded footage can stop detection. Test with clean video.
- The camera needs https or localhost. Ask for it from a button press, and start audio in that same press.

## Testing
- `fakeHand({ x, y, s, rot, thumb, curl, pinch, at })` with `CURL.peace` and so on goes straight into `gestures.update`, in Node as well.
- Real tracker with no person: start Chrome with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-video-capture=clip.mjpeg`. See `tools/camera.mjs` in the example repo.
