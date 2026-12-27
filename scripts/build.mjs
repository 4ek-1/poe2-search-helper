// Bundles src/main.ts into one inline <script> and writes dist/index.html + dist/stats.json + dist/items.json + dist/mods.json.
// Usage: npm run build   (or npm run watch to rebuild on save)
import * as esbuild from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));

const HEADERS = `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
`;

async function writePage(js) {
  const page = await readFile(join(root, 'src/page.html'), 'utf8');
  // base layout + the game-style theme layer (src/theme.css overrides colours, type, frames)
  const css = (await readFile(join(root, 'src/styles.css'), 'utf8')) + '\n' + (await readFile(join(root, 'src/theme.css'), 'utf8'));
  // Function replacers so "$" in the code is not treated as a pattern.
  const html = page
    .replace('<!-- @VERSION -->', () => version)
    .replace('/* @STYLES */', () => css.trim())
    .replace('/* @APP */', () => js.trim().replace(/<\/script/gi, '<\\/script'));
  await mkdir(join(root, 'dist'), { recursive: true });
  await writeFile(join(root, 'dist/index.html'), html);
  await copyFile(join(root, 'data/stats.json'), join(root, 'dist/stats.json'));
  await copyFile(join(root, 'data/items.json'), join(root, 'dist/items.json'));
  await copyFile(join(root, 'data/mods.json'), join(root, 'dist/mods.json'));
  // response headers for the website (Cloudflare reads this file; other hosts ignore it)
  await writeFile(join(root, 'dist/_headers'), HEADERS);
  // Cloudflare Pages: the Worker (search log) runs for /api/* only; the rest is served as plain files.
  await esbuild.build({
    entryPoints: [join(root, 'src/web/pages.ts')],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    charset: 'utf8',
    outfile: join(root, 'dist/_worker.js'),
    logLevel: 'warning',
  });
  await writeFile(join(root, 'dist/_routes.json'), JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }) + '\n');
  console.log(`dist/index.html ${(html.length / 1024).toFixed(1)} KB`);
}

const options = {
  entryPoints: [join(root, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  define: { __APP_VERSION__: JSON.stringify(version) },
  minify: !watch,
  write: false,
  logLevel: 'warning',
  plugins: [{
    name: 'inline-page',
    setup(build) {
      build.onEnd(async (r) => {
        if (r.errors.length) return;
        await writePage(r.outputFiles[0].text);
      });
    },
  }],
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('watching src/ ...');
} else {
  await esbuild.build(options);
}
