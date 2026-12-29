// Bundles src/main.ts and writes the page twice:
//   dist/           the website: index.html + app.<hash>.js (no inline script), headers and the Worker
//   dist-artifact/  the claude.ai page: one index.html with the script inside
// plus stats.json, items.json and mods.json in both.
// Usage: npm run build   (or npm run watch to rebuild on save)
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slots, pathOf } from './art/icons.mjs';
import { sceneSvg } from './art/scene.mjs';
import { torchSvg } from './art/torch.mjs';
import { emblemSvg } from './art/emblem.mjs';
import { iconFiles } from './art/favicon.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));

const HEADERS = `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com; object-src 'none'; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
`;

// The 8-bit theme's own font and pictures, put inside the page as data: URIs.
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
async function artCss() {
  const font = (await readFile(join(root, 'src/assets/stone-pixel.woff'))).toString('base64');
  const face = `/* Stone Pixel: modified from Chakra Petch, Copyright 2018 The Chakra Petch Project Authors, SIL Open Font License 1.1 */
@font-face{font-family:"Stone Pixel";src:url(data:font/woff;base64,${font}) format("woff");font-display:swap}`;
  const pictures = `:root{--scene:${uri(sceneSvg())};--torch-a:${uri(torchSvg())};--torch-b:${uri(torchSvg(true))};--emblem:${uri(emblemSvg())}}`;
  const masks = Object.entries(slots).map(([id, a]) =>
    `.slot[data-slot="${id}"]{--art:${uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' shape-rendering='crispEdges'><path d='${pathOf(a)}'/></svg>`)}}`).join('\n');
  return { face, pictures: `${pictures}\n${masks}` };
}

async function writePage(js) {
  const page = await readFile(join(root, 'src/page.html'), 'utf8');
  // base layout + the 8-bit theme layer (src/theme.css overrides colours, type, frames) + its pictures
  const { face, pictures } = await artCss();
  const css = [face, await readFile(join(root, 'src/styles.css'), 'utf8'), await readFile(join(root, 'src/theme.css'), 'utf8'), pictures].join('\n');
  const filled = page
    .replace('<!-- @VERSION -->', () => version)
    .replace('/* @STYLES */', () => css.trim());
  const SLOT = '<script>\n/* @APP */\n</script>';
  const META = /<meta name="claude:search"[^>]*>\n/;
  if (!filled.includes(SLOT) || !META.test(filled)) throw new Error('page.html lost its script slot or claude:search meta');
  // Function replacers so "$" in the code is not treated as a pattern.
  const artifact = filled.replace(SLOT, () => `<script>\n${js.trim().replace(/<\/script/gi, '<\\/script')}\n</script>`);
  // the website runs the script from its own file, so the policy needs no 'unsafe-inline'
  const appName = `app.${createHash('sha256').update(js).digest('hex').slice(0, 12)}.js`;
  const web = filled.replace(META, '').replace(SLOT, () => `<script src="/${appName}"></script>`);
  for (const [dir, html] of [['dist', web], ['dist-artifact', artifact]]) {
    await mkdir(join(root, dir), { recursive: true });
    await writeFile(join(root, dir, 'index.html'), html);
    for (const name of ['stats.json', 'items.json', 'mods.json']) await copyFile(join(root, 'data', name), join(root, dir, name));
  }
  // one script file in dist/: the one this index.html names
  for (const name of await readdir(join(root, 'dist'))) if (/^app\..*\.js$/.test(name)) await rm(join(root, 'dist', name));
  await writeFile(join(root, 'dist', appName), js);
  // tab and home-screen icons, drawn from the header emblem
  for (const [name, data] of Object.entries(iconFiles())) await writeFile(join(root, 'dist', name), data);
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
  console.log(`dist/index.html ${(web.length / 1024).toFixed(1)} KB + ${appName} · dist-artifact/index.html ${(artifact.length / 1024).toFixed(1)} KB`);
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
