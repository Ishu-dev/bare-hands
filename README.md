# Bare Hands

![Strings pulled out of the air, an X-ray window over a face and hand, shadow animals, and a pot being shaped](docs/assets/demo.gif)

Four things to do with a webcam and your hands. **[Try it](https://ishu-dev.github.io/bare-hands/)**, or press "Watch without one" if you have no camera.

| Mode | What your hands do |
|---|---|
| **Strings** | Pinch with both hands and pull a string out of the air. Longer is lower. Let go, then flick it. Six strings, five scales, two of them ragas. |
| **X-ray** | Pinch and drag to cut a window. Your skull and hand bones show inside it, and the jaw moves when you talk. |
| **Shadows** | Hold a sign and the shadow of your hand grows into an animal: ✌️ rabbit, 🤘 fox, 👌 peacock, two open hands for a bird. Open your hand and it runs off. |
| **Clay** | Press a spinning pot with open hands, or pinch the wall to pull it out. The clay keeps its volume, so squeezing makes it taller. ✌️ changes the glaze. Save it as an STL for 3D printing. |

Hold both fists for a second to start over. Keys 1 to 4 switch modes.

![One still from each mode](docs/assets/modes.jpg)

## Use the hand tracking in your own project

[`docs/skill/hand-gestures`](docs/skill/hand-gestures) works on its own. Copy `hands.js`:

```js
import { Tracker, Gestures, openCamera } from './hands.js';

await openCamera(video);
const tracker = await Tracker.create({ hands: 2 });
const gestures = new Gestures();

function loop(now) {
  requestAnimationFrame(loop);
  const raw = tracker.read(video, now);
  if (!raw) return;
  const { hands, events } = gestures.update(raw.hands, now);
  // hands[0].pose is 'open', 'fist', 'peace', 'horns', 'point', 'ok'...
  // events has pinchstart and pinchend, with x and y
}
```

`starter.html` is a full page in about 40 lines. `fake-hands.js` makes hands from numbers, so you can test with no camera. `SKILL.md` lets a coding agent such as Claude Code add all this to a project for you.

## How it works

MediaPipe finds 21 points on each hand and 478 on the face. The gesture engine steadies them, matches each hand to the one it saw before, and turns them into poses and events. Every mode reads only that.

The skull is sculpted from distance fields in [`tools/skull.py`](tools/skull.py). Strings are Karplus-Strong synthesis. There are no samples or downloaded models apart from MediaPipe's own.

The camera picture is processed on your device and is not sent anywhere. The page loads its libraries, fonts and tracking models from public servers.

## Run it

```
npm start    # then open http://localhost:8080
npm test
```

The film above uses the made-up demo hands. The real tracker was checked on recorded video and photos of hands. It struggles in low light, and when one hand covers the other.

## Credits

The strings and X-ray ideas come from reels by [Yurii](https://www.instagram.com/reel/DhhuCjoB6ds/) and [Eli Utley](https://www.instagram.com/reel/DhKenOKpuJI/). No code or footage of theirs is used here. Built with [MediaPipe](https://ai.google.dev/edge/mediapipe) (Apache 2.0) and [three.js](https://threejs.org) (MIT). MIT licence.
