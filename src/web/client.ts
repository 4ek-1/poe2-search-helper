/**
 * The website's side of the search log: the same small database shape the artifact host gives
 * (log.ts), backed by the Worker (worker.ts). The owner code stays on this device.
 */
import type { Db } from '../log';

export const CODE_KEY = 'poe2-owner-code';

/** 'ok', or why the log cannot be turned on with this code. */
export type CodeCheck = 'ok' | 'wrong' | 'wait' | 'unset' | 'offline';

/** Header values must be plain ASCII, and the code may be Thai. */
const header = (code: string): Record<string, string> => ({ 'x-owner-code': encodeURIComponent(code) });

export async function checkCode(code: string): Promise<CodeCheck> {
  try {
    const r = await fetch('/api/log/check', { headers: header(code) });
    if (r.status === 204) return 'ok';
    if (r.status === 401) return 'wrong';
    if (r.status === 429) return 'wait';
    return r.status === 503 ? 'unset' : 'offline';
  } catch { return 'offline'; }
}

const newId = (): string => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export function webDb(code: string): Db {
  return {
    collection: () => ({
      doc: () => {
        const id = newId();
        return {
          set: async (entry: Record<string, unknown>) => {
            const r = await fetch('/api/log', {
              method: 'POST',
              headers: { 'content-type': 'application/json', ...header(code) },
              body: JSON.stringify({ id, entry }),
              keepalive: true,
            });
            if (!r.ok) throw new Error(`log ${r.status}`);
          },
        };
      },
    }),
  };
}
