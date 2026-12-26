// Packs the whole project into one versioned zip: releases/poe2-search-helper-v{version}.zip
// (version from package.json). No dependencies: a small zip writer on node:zlib (deflate + crc32, Node 22+).
// Policy: keep only the newest zip. After writing, the script lists older
// {name}-v*.zip files in the same folder; --prune deletes them.
//
//   npm run release                    → ./releases/
//   RELEASE_DIR=/some/dir npm run release
//   npm run release -- --prune         → also delete older zips
//
// Left out: node_modules, .test-out, releases, .git, and the zip folder itself.
import { deflateRawSync, crc32 } from 'node:zlib';
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const outDir = resolve(process.env.RELEASE_DIR || join(root, 'releases'));
const name = `${pkg.name}-v${pkg.version}`;
const out = join(outDir, `${name}.zip`);
const SKIP = new Set(['node_modules', '.test-out', 'releases', '.git']);

if (existsSync(out) && !process.argv.includes('--force')) {
  console.error(`${out} already exists. Bump "version" in package.json first (or pass --force).`);
  process.exit(1);
}

function walk(dir, acc = []) {
  for (const f of readdirSync(dir).sort()) {
    if (SKIP.has(f)) continue;
    const p = join(dir, f);
    if (resolve(p) === outDir) continue;
    const s = statSync(p);
    if (s.isDirectory()) walk(p, acc); else acc.push(p);
  }
  return acc;
}

// DOS date/time for the zip headers
const now = new Date();
const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

const local = [], central = [];
let offset = 0;
for (const file of walk(root)) {
  const nameBuf = Buffer.from(`${name}/${relative(root, file).split('\\').join('/')}`, 'utf8');
  const data = readFileSync(file);
  const comp = deflateRawSync(data, { level: 9 });
  const crc = crc32(data) >>> 0;
  const h = Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
  h.writeUInt16LE(dosTime, 10); h.writeUInt16LE(dosDate, 12); h.writeUInt32LE(crc, 14);
  h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nameBuf.length, 26);
  local.push(h, nameBuf, comp);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
  c.writeUInt16LE(8, 10); c.writeUInt16LE(dosTime, 12); c.writeUInt16LE(dosDate, 14); c.writeUInt32LE(crc, 16);
  c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nameBuf.length, 28);
  c.writeUInt32LE(offset, 42);
  central.push(c, nameBuf);
  offset += h.length + nameBuf.length + comp.length;
}
const cd = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
mkdirSync(outDir, { recursive: true });
writeFileSync(out, Buffer.concat([...local, cd, end]));
console.log(`${out} (${central.length / 2} files, ${(statSync(out).size / 1024).toFixed(0)} KB)`);

// keep only the newest zip
const older = readdirSync(outDir).filter((f) => f.startsWith(`${pkg.name}-v`) && f.endsWith('.zip') && f !== `${name}.zip`);
if (older.length) {
  if (process.argv.includes('--prune')) {
    for (const f of older) unlinkSync(join(outDir, f));
    console.log(`Deleted older zips: ${older.join(', ')}`);
  } else {
    console.log(`Older zips to remove (keep only the newest): ${older.join(', ')}`);
  }
}
