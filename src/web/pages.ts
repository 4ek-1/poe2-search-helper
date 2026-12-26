/**
 * Entry of dist/_worker.js, the Worker that Cloudflare Pages runs for this site ("advanced mode").
 * Only the default export goes out. scripts/build.mjs also writes dist/_routes.json so that it runs
 * for /api/* only; every other file is served as it is, with the headers in dist/_headers.
 */
import { handle } from './worker';

export default { fetch: handle };
