// Pictures for README.md, made from the built page and our own pixel art, so they can be remade after a change.
// Usage:  npm run build && node scripts/readme/make.mjs [screens] [banner] [banner-phone] [phones] [bits]      (no name = all)
// Needs a throwaway folder with a browser, the Thai font and the page: docs/readme/README.md says how.
// Every search shown is one of the page's own examples (src/config.ts EXAMPLES), never something a person typed.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bannerScene } from './scene.mjs';
import { emblemSvg } from '../art/emblem.mjs';
import { torchSvg } from '../art/torch.mjs';
import { art, slots, pathOf } from '../art/icons.mjs';

const SHOT = process.env.SHOT_DIR || '/tmp/shot';
const need = createRequire(path.join(SHOT, 'x.js'));
const pick = (m) => m.default ?? m;
const chromium = pick(need('@sparticuz/chromium')), puppeteer = pick(need('puppeteer-core'));
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..');
const outDir = path.join(root, 'docs/readme'), tmp = path.join(SHOT, 'readme');
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(tmp, { recursive: true });
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);

const LOOP = 6, FPS = 10; // seconds and frames of the banner's loop
/** Every animation gets a length that fits a whole number of times in the loop, so the banner repeats without a jump. */
const retime = (svg) => svg.replace(/dur='([\d.]+)s'/g, (_, d) => `dur='${LOOP / Math.max(1, Math.round(LOOP / d))}s'`);
const scoped = (svg, p) => svg.replace(/id='(\w+)'/g, `id='${p}$1'`).replace(/url\(#(\w+)\)/g, `url(#${p}$1)`);

/** Soft light in flat rings instead of a smooth fade: closer to 8-bit, and the moving picture stays small. */
const ringed = (svg, n = 6) => svg.replace(/(<radialGradient id='\w+'>)(.*?)<\/radialGradient>/g, (_, open, inner) => {
  const st = [...inner.matchAll(/offset='([\d.]+)' stop-color='(#\w+)' stop-opacity='([\d.]+)'/g)].map((m) => [+m[1], m[2], +m[3]]);
  const at = (k) => { const i = Math.max(1, st.findIndex((x) => x[0] >= k)), [a, , p] = st[i - 1], [b, c, q] = st[i]; return [c, (p + (q - p) * ((k - a) / (b - a))).toFixed(3)]; };
  return open + Array.from({ length: n }, (_, i) => { const [c, q] = at((i + 0.5) / n), s = `stop-color='${c}' stop-opacity='${q}'/>`; return `<stop offset='${i / n}' ${s}<stop offset='${(i + 1) / n}' ${s}`; }).join('') + '</radialGradient>';
});

const types = { '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u.startsWith('/tmp-readme/') ? path.join(tmp, path.basename(u)) : u === '/stone-pixel.woff' ? path.join(root, 'src/assets/stone-pixel.woff') : path.join(SHOT, 'site', u === '/' ? 'index.html' : path.basename(u));
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--no-proxy-server'], headless: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 1. real screens of the built page ----------
const VW = 390, VH = 844;
async function screens() {
  const p = await browser.newPage();
  await p.setViewport({ width: VW, height: VH, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await p.goto(URL0, { waitUntil: 'networkidle0' }); await wait(600);
  const tap = async (s) => { await p.click(s); await wait(350); };
  const shot = async (n) => { await p.evaluate(() => document.activeElement?.blur()); await p.mouse.move(1, 1); await wait(200); await p.screenshot({ path: path.join(tmp, n + '.png') }); };
  const top = (sel, gap) => p.evaluate((s, g) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY - g); }, sel, gap);
  await tap('#firstoff'); // no test search is ever sent
  await shot('s-menu');
  await tap('[data-qmode="type"]');
  await p.type('#req', 'แหวน แรร์ ชีวิต 60 ต้านธาตุรวม 70 ไม่เกิน 5 ex'); await tap('#parse');
  await shot('s-type');
  await top('.sum', 144); await wait(200); await shot('s-sum');
  await p.evaluate(() => scrollTo(0, 0)); await tap('#qback'); await tap('[data-qmode="kit"]');
  await top('#slots', 144); await wait(200); await shot('s-slots');
  await p.close();
}

// ---------- 2. shared look ----------
const CSS = `
@font-face{font-family:"Stone Pixel";src:url(/stone-pixel.woff) format("woff")}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:transparent}
body{font-family:"Stone Pixel","Noto Sans Thai",sans-serif;color:#ebe1ca}
svg{display:block;position:absolute;overflow:visible}
.phone{position:absolute;background:#0a0706;padding:6px;box-shadow:0 0 0 4px #000,0 0 0 8px #7a5c33,0 0 0 12px #000,12px 16px 0 8px rgba(0,0,0,.5)}
.phone::before{content:"";position:absolute;inset:-8px;background:linear-gradient(#c39a56,#c39a56) left top,linear-gradient(#c39a56,#c39a56) right top,linear-gradient(#c39a56,#c39a56) left bottom,linear-gradient(#c39a56,#c39a56) right bottom;background-size:8px 8px;background-repeat:no-repeat}
.phone img{display:block;width:100%;position:relative}
.plate{background:#d8c597;color:#231806;box-shadow:inset 4px 4px 0 #efe0b8,inset -4px -4px 0 #9d8555,0 0 0 4px #000,0 8px 0 4px rgba(0,0,0,.55);white-space:nowrap}
.stone{background:#28231b;color:#f5da9b;box-shadow:inset 4px 4px 0 #4a4132,inset -4px -4px 0 #0b0907,0 0 0 4px #000,0 8px 0 4px rgba(0,0,0,.55);white-space:nowrap}
`;
const doc = (w, h, body) => `<!doctype html><meta charset=utf8><link rel=stylesheet href="/local.css"><style>${CSS}html,body{width:${w}px;height:${h}px;overflow:hidden}</style>${body}`;
async function open(w, h, dpr, body) {
  fs.writeFileSync(path.join(tmp, `p${process.pid}.html`), doc(w, h, body));
  const p = await browser.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  await p.goto(URL0 + `tmp-readme/p${process.pid}.html`, { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready); await wait(200);
  return p;
}
const place = (svg, x, y, w, h, p) => scoped(ringed(retime(svg)), p).replace('<svg ', `<svg style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" `).replace(/ width='\d+' height='\d+'/, '');
const phone = (n, x, y, w) => `<div class=phone style="left:${x}px;top:${y}px;width:${w}px"><img src="/tmp-readme/${n}.png"></div>`;
const rim = (w, h) => `<div style="position:absolute;inset:0;box-shadow:inset 0 0 0 4px #000,inset 0 0 0 8px #7a5c33,inset 0 0 0 12px #000"></div>`
  + [[16, 16], [w - 24, 16], [16, h - 24], [w - 24, h - 24]].map(([x, y]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:8px;height:8px;background:#c39a56"></div>`).join('');

// ---------- 3. banner: wide for computers, tall for phones ----------
const U = 4; // one art pixel
const title = (size) => `<div style="font-size:${size}px;line-height:1.28;text-shadow:4px 4px 0 #000"><div style="color:#f6ead0">ตัวช่วยตั้งค่า</div><div style="color:#ffbb3d">ค้นหาเทรด</div></div>`;
const wide = () => {
  const W = 1280, H = 480;
  return [W, H, place(bannerScene(W / U, H / U, {
    floor: 104, moon: [187, 11], temple: { x: 54, tiers: 6, step: 6, rise: 7 }, columns: [[198, 34]],
    stars: [[14, 14], [26, 38], [8, 52], [92, 10], [86, 32], [104, 22], [98, 50], [118, 8], [136, 13], [150, 7], [164, 16], [174, 30], [205, 9], [204, 38], [222, 6], [260, 5], [262, 40], [308, 12], [312, 40], [304, 64], [180, 50], [34, 8]],
  }), 0, 0, W, H, 'sc')
    + place(emblemSvg(), 54 * U - 88, 4, 176, 176, 'em')
    + `<div style="position:absolute;left:400px;top:96px">${title(70)}</div>`
    + `<div style="position:absolute;left:402px;top:282px;font-size:28px;color:#e2bd72;text-shadow:2px 2px 0 #000;letter-spacing:1px">PoE2 trade search helper</div>`
    + `<div class=plate style="position:absolute;left:404px;top:336px;font-size:28px;padding:9px 20px 7px">พิมพ์ไทยได้ เปิดเว็บเทรดให้เลย</div>`
    + phone('s-menu', 842, 66, 172) + phone('s-sum', 1062, 40, 172) + rim(W, H)];
};
const tall = () => {
  const W = 720, H = 1000;
  return [W, H, place(bannerScene(W / U, H / U, {
    floor: 214, moon: [152, 72], temple: { x: 90, tiers: 8, step: 8, rise: 9 }, columns: [[8, 40], [166, 52]],
    stars: [[14, 14], [26, 38], [10, 60], [40, 10], [52, 26], [128, 12], [134, 36], [168, 50], [146, 104], [20, 84], [168, 96], [8, 104], [122, 50], [58, 48]],
  }), 0, 0, W, H, 'sc')
    + place(torchSvg(), 96, 32, 96, 120, 'ta') + place(torchSvg(true), W - 192, 32, 96, 120, 'tb')
    + place(emblemSvg(), W / 2 - 88, 8, 176, 176, 'em')
    + `<div style="position:absolute;left:0;right:0;top:172px;text-align:center">${title(84)}</div>`
    + `<div style="position:absolute;left:0;right:0;top:398px;text-align:center;font-size:42px;color:#e2bd72;text-shadow:3px 3px 0 #000">PoE2 trade search helper</div>`
    + phone('s-menu', 100, 480, 222) + phone('s-sum', 398, 480, 222) + rim(W, H)];
};
async function banner(name, [w, h, body], dpr) {
  const p = await open(w, h, dpr, body);
  const dir = path.join(tmp, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const n = process.env.STILL ? 1 : LOOP * FPS;
  for (let i = 0; i < n; i++) {
    // start after every delayed animation has begun, then step through one loop
    await p.evaluate((t) => { for (const s of document.querySelectorAll('svg')) { s.pauseAnimations(); s.setCurrentTime(t); } }, LOOP * 2 + i / FPS);
    await p.screenshot({ path: path.join(dir, String(i).padStart(3, '0') + '.png') });
  }
  await p.close();
  execFileSync('python3', ['-I', path.join(here, 'apng.py'), dir, path.join(outDir, name + '.png'), String(FPS)], { stdio: 'inherit' });
}

// ---------- 4. four phones with captions: a row for computers, two by two for phones ----------
const SHOTS = [['s-menu', 'เลือกวิธีค้นหา'], ['s-type', 'พิมพ์หาไอเทม'], ['s-sum', 'ดูก่อนเปิด'], ['s-slots', 'เลือกจากช่อง']];
async function phones(name, cols) {
  const pw = 252, ph = Math.round((pw - 12) * VH / VW) + 12, cw = pw + 48, ch = ph + 104, W = cw * cols, H = ch * Math.ceil(4 / cols);
  const body = SHOTS.map(([n, t], i) => { const x = (i % cols) * cw + 24, y = Math.floor(i / cols) * ch + 16;
    return phone(n, x, y, pw) + `<div style="position:absolute;left:${x - 24}px;width:${cw}px;top:${y + ph + 24}px;text-align:center"><span class=plate style="display:inline-block;font-size:28px;padding:8px 16px 6px">${t}</span></div>`; }).join('');
  const p = await open(W, H, 1.5, body);
  await p.screenshot({ path: path.join(outDir, name + '.png'), omitBackground: true }); await p.close();
}

// ---------- 5. small pieces: link buttons, heading icons, divider ----------
const ico = (a, c, s) => `<svg style="position:static;flex:none;width:${s}px;height:${s}px" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="${c}" d="${pathOf(a)}"/></svg>`;
async function piece(name, w, h, body, dpr = 2) { const p = await open(w, h, dpr, body); await p.screenshot({ path: path.join(outDir, name + '.png'), omitBackground: true }); await p.close(); }
async function bits() {
  const button = (name, cls, icon, text, w) => piece(name, w, 68, `<div class=${cls} style="position:absolute;left:4px;top:4px;width:${w - 8}px;height:52px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:28px;padding-top:2px">${ico(art[icon], cls === 'plate' ? '#231806' : '#e2bd72', 24)}<span>${text}</span></div>`);
  await button('btn-open', 'plate', 'open', 'เปิดเว็บ', 160);
  await button('btn-new', 'stone', 'quick', 'มีอะไรใหม่', 186);
  await button('btn-dev', 'stone', 'gear', 'รับงานต่อ', 182);
  const tile = (name, a, c) => piece(name, 40, 40, `<div style="position:absolute;inset:0;background:#080706;box-shadow:inset 0 0 0 2px #000,inset 0 0 0 4px ${c};display:grid;place-items:center">${ico(a, c, 24)}</div>`);
  await tile('ico-how', art.quick, '#ffff77'); await tile('ico-can', art.stats, '#a2a2ff'); await tile('ico-know', art.paste, '#e0883f'); await tile('ico-dev', art.gear, '#c8c8c8');
  let d = ''; for (let i = 0; i < 9; i++) d += `<path transform="translate(${i * 24} 0)" fill="#a5773c" d="M0 6h3V3h3V0h12v3h3v3h3v3h-6V6h-3V3h-6v3H6v3H0z"/>`;
  await piece('divider', 216, 12, `<svg style="left:0;top:1px;width:216px;height:9px" viewBox="0 0 216 9" shape-rendering="crispEdges">${d}</svg>`);
}

if (want('screens') || !fs.existsSync(path.join(tmp, 's-menu.png'))) await screens();
if (want('banner')) await banner('banner', wide(), 1.5);
if (want('banner-phone')) await banner('banner-phone', tall(), 1);
if (want('phones')) { await phones('phones', 4); await phones('phones-small', 2); }
if (want('bits')) await bits();
await browser.close(); srv.close(); fs.rmSync(path.join(tmp, `p${process.pid}.html`), { force: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) console.log(f, (fs.statSync(path.join(outDir, f)).size / 1024).toFixed(0) + ' KB');
