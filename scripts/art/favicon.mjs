// Tab and home-screen icons for the website, drawn from the header emblem (our own art, not the game's).
import { deflateSync } from 'node:zlib';
import { ART, COLOR } from './emblem.mjs';

const BG = '#1c1915'; // header colour, behind the home-screen icons (phones need an opaque picture)

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => (buf.reduce((c, b) => CRC[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), out.length - 4);
  return out;
};
const rgba = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

/** Square PNG: the 14x14 emblem at a whole-number scale in the middle, so pixels stay sharp. */
function png(size, scale, bg) {
  const off = Math.floor((size - 14 * scale) / 2);
  const raw = Buffer.alloc(size * (size * 4 + 1)); // one filter byte (0) before every row
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ch = ART[Math.floor((y - off) / scale)]?.[Math.floor((x - off) / scale)];
      const hex = COLOR[ch] ?? bg;
      if (hex) raw.set(rgba(hex), y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6, 0, 0, 0], 8); // 8 bit RGBA
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** .ico holding PNG pictures. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(([size, data], i) => {
    const e = 6 + 16 * i;
    head.set([size, size, 0, 0], e);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(at, e + 12);
    at += data.length;
  });
  return Buffer.concat([head, ...images.map(([, data]) => data)]);
}

function svg() {
  const paths = Object.entries(COLOR).map(([ch, fill]) => {
    let d = '';
    ART.forEach((row, y) => { for (const m of row.matchAll(new RegExp(ch + '+', 'g'))) d += `M${m.index + 1} ${y + 1}h${m[0].length}v1h-${m[0].length}z`; });
    return `<path fill="${fill}" d="${d}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${paths}</svg>\n`;
}

export function iconFiles() {
  const manifest = {
    name: 'ตัวช่วยตั้งค่าค้นหาเทรด PoE2',
    short_name: 'PoE2 Trade',
    start_url: '/',
    display: 'browser',
    background_color: BG,
    theme_color: BG,
    icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
  };
  return {
    'favicon.svg': svg(),
    'favicon.ico': ico([[16, png(16, 1)], [32, png(32, 2)], [48, png(48, 3)]]),
    'apple-touch-icon.png': png(180, 9, BG),
    'icon-192.png': png(192, 10, BG),
    'icon-512.png': png(512, 28, BG),
    'site.webmanifest': JSON.stringify(manifest, null, 2) + '\n',
  };
}
