import { sound } from '../sound.js';
export class Xray {
  id = 'xray'; label = 'X-ray'; hint = 'Pinch and drag to cut a window. Pinch inside one to move it.'; wantsFace = true;
  constructor(bones) { this.bones = bones; this.reset(); }
  reset() { this.boxes = []; this.grab = new Map(); this.all = false; }
  update(f) {
    const ids = new Set(f.hands.map((h) => h.id));
    for (const e of f.events) {
      if (e.type === 'pinchstart') {
        const b = [...this.boxes].reverse().find((b) => e.x > b.x && e.x < b.x + b.w && e.y > b.y && e.y < b.y + b.h);
        if (b) this.grab.set(e.hand.id, { b, dx: e.x - b.x, dy: e.y - b.y });
        else { const nb = { x: e.x, y: e.y, w: 0, h: 0, open: true }; this.boxes.push(nb); if (this.boxes.length > 4) this.boxes.shift(); this.grab.set(e.hand.id, { b: nb, ox: e.x, oy: e.y }); }
      }
      if (e.type === 'pinchend') this.drop(e.hand.id);
    }
    for (const id of this.grab.keys()) if (!ids.has(id)) this.drop(id);
    for (const h of f.hands) {
      const g = this.grab.get(h.id); if (!g) continue; const { x, y } = h.pinch;
      if (g.ox === undefined) { g.b.x = x - g.dx; g.b.y = y - g.dy; }
      else Object.assign(g.b, { x: Math.min(x, g.ox), y: Math.min(y, g.oy), w: Math.abs(x - g.ox), h: Math.abs(y - g.oy) });
    }
  }
  drop(id) { const g = this.grab.get(id); if (!g) return; this.grab.delete(id); if (g.b.open) { g.b.open = false; if (g.b.w < .06 || g.b.h < .06) this.boxes = this.boxes.filter((b) => b !== g.b); else sound.shutter(); } }
  draw(g, view, f) {
    const boxes = this.all ? [{ x: view.left, y: view.top, w: view.right - view.left, h: view.bottom - view.top, full: true }] : this.boxes;
    if (!boxes.length) return;
    const film = this.bones.render(f.hands, f.head, view);
    for (const b of boxes) {
      g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
      g.globalCompositeOperation = 'saturation'; g.fillStyle = '#000'; g.fillRect(b.x, b.y, b.w, b.h);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#1d3a5c'; g.fillRect(b.x, b.y, b.w, b.h);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(3,9,20,.42)'; g.fillRect(b.x, b.y, b.w, b.h);
      g.globalCompositeOperation = 'screen'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(film, 0, 0); g.restore();
      g.restore();
      if (b.full) continue;
      const c = Math.min(.05, b.w / 3, b.h / 3); g.strokeStyle = '#d9efff'; g.lineCap = 'butt'; g.lineWidth = .0014; g.globalAlpha = .5; g.strokeRect(b.x, b.y, b.w, b.h); g.globalAlpha = 1; g.lineWidth = .006;
      for (const [x, y, sx, sy] of [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]]) { g.beginPath(); g.moveTo(x + sx * c, y); g.lineTo(x, y); g.lineTo(x, y + sy * c); g.stroke(); }
    }
  }
}
