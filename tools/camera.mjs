// Plays a video file into Chrome as if it were the webcam, so the real tracker runs on real hands.
// node tools/camera.mjs <file.mjpeg> <mode 0-3> <outdir> <seconds,...> [all]
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW), [, , file, m, out, ts, all] = process.argv;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer(async (q, r) => { try { const p = new URL(q.url, 'http://x').pathname; const b = await readFile(join('docs', p === '/' ? 'index.html' : p)); r.setHeader('content-type', T[extname(p) || '.html'] || 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__bh); await p.evaluate((i) => __bh.pick(i), +m); await p.click('#go');
await p.waitForFunction(() => __bh.source === 'camera', null, { timeout: 60000 });
await p.evaluate((all) => { __bh.modes[1].all = !!all; window.log = []; __bh.t = () => document.querySelector('video').currentTime.toFixed(1); window.n = 0; const f = () => { n++; for (const e of __bh.frame.events) if (e.type === 'pose') log.push(__bh.t()+':'+e.to); requestAnimationFrame(f); }; f(); }, all);
let t = 0; for (const s of ts.split(',').map(Number)) { await p.waitForTimeout((s - t) * 1000); t = s; await p.screenshot({ path: `${out}/cam${m}_${s}.jpg`, type: 'jpeg', quality: 80 }); }
console.log(await p.evaluate((t) => ({ fps: Math.round(n / t), poses: log.join(' '), strings: __bh.modes[0].list.map((s) => s.name).join(','), boxes: __bh.modes[1].boxes.length, animals: __bh.modes[2].count, now: __bh.hands() }), t), errs.length ? errs : 'no errors');
await b.close(); srv.close();
