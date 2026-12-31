// Films one demo mode as PNG frames. node tools/film.mjs <mode> <outdir> <from> <to> <fps> [WxH]
import http from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW), [, , m, out, a, z, fps, size = '960x540'] = process.argv, [w, h] = size.split('x').map(Number);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer(async (q, r) => { try { const p = new URL(q.url, 'http://x').pathname; const b = await readFile(join('docs', p === '/' ? 'index.html' : p)); r.setHeader('content-type', T[extname(p) || '.html'] || 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'], executablePath: process.env.CHROME }), p = await b.newPage({ viewport: { width: w, height: h } });
await mkdir(out, { recursive: true }); await p.goto(`http://localhost:${srv.address().port}/?manual`); await p.waitForFunction(() => window.__bh);
await p.evaluate((i) => { __bh.live(); __bh.pick(i); document.querySelectorAll('header,nav,#tools').forEach((e) => { e.style.display = 'none'; }); }, +m);
let t = 0, n = 0; const step = 1 / 30;
for (let shot = +a; shot < +z; shot += 1 / fps) { await p.evaluate(([t0, t1, s]) => { for (let t = t0; t < t1 - 1e-6; t += s) __bh.step(1000 + t * 1000); }, [t, Math.ceil(shot / step) * step, step]); t = Math.ceil(shot / step) * step; await p.screenshot({ path: `${out}/${m}_${String(n++).padStart(4, '0')}.png` }); }
await b.close(); srv.close();
