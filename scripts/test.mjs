// Bundles tests/*.test.ts for Node and runs them with node:test.
import * as esbuild from 'esbuild';
import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = (await readdir(join(root, 'tests'))).filter((f) => f.endsWith('.test.ts'));
const outdir = join(root, '.test-out');
await esbuild.build({
  entryPoints: files.map((f) => join(root, 'tests', f)),
  bundle: true, platform: 'node', format: 'esm', outdir, outExtension: { '.js': '.mjs' },
  logLevel: 'warning',
  define: { __APP_VERSION__: '"test"' },
});
const r = spawnSync(process.execPath, ['--test', ...files.map((f) => join(outdir, f.replace(/\.ts$/, '.mjs')))], { stdio: 'inherit', cwd: root });
process.exit(r.status ?? 1);
