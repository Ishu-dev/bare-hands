// Runs one demo mode frame by frame and saves stills. PW=<playwright-core> node tools/check.mjs <mode 0-3> <outdir> t1,t2,... [WxH]
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW), [, , m, out, ts, size = '1280x720'] = process.argv, [w, h] = size.split('x').map(Number);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer(async (q, r) => { try { const p = new URL(q.url, 'http://x').pathname; const b = await readFile(join('docs', p === '/' ? 'index.html' : p)); r.setHeader('content-type', T[extname(p) || '.html'] || 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'], executablePath: process.env.CHROME }), p = await b.newPage({ viewport: { width: w, height: h } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (c) => c.type() === 'error' && errs.push(c.text())); p.on('response', (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
await p.goto(`http://localhost:${srv.address().port}/?manual`); await p.waitForFunction(() => window.__bh, null, { timeout: 30000 });
await p.evaluate((i) => { __bh.live(); __bh.pick(i); }, +m); let t = 0; const log = [];
for (const want of ts.split(',').map(Number)) {
  log.push(await p.evaluate(([a, z]) => { const seen = []; for (let t = a; t < z; t += 1 / 30) { const draw = t + 1 / 30 >= z; const M = __bh.modes; __bh.step(1000 + t * 1000); for (const e of __bh.frame.events) if (e.type === 'pose') seen.push(`${t.toFixed(1)}:${e.to}`); } const M = __bh.modes; return { t: z, seen: seen.join(' '), strings: M[0].list.map((s) => s.name).join(','), boxes: M[1].boxes.length, animals: M[2].count, pot: +M[3].h.toFixed(2), r: [M[3].r[0], M[3].r[36], M[3].r[71]].map((v) => +v.toFixed(2)).join('/') }; }, [t, want]));
  t = want; await p.screenshot({ path: `${out}/m${m}_${want}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(`mode ${m}`, errs.length ? errs : 'no errors'); log.forEach((l) => console.log(JSON.stringify(l))); await b.close(); srv.close();
