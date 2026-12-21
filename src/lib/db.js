// Thin helpers over Cloudflare D1.
export const all = async (env, sql, ...p) => (await env.DB.prepare(sql).bind(...p).all()).results || [];
export const first = (env, sql, ...p) => env.DB.prepare(sql).bind(...p).first();
export const run = (env, sql, ...p) => env.DB.prepare(sql).bind(...p).run();

export async function loadSettings(env) {
  const rows = await all(env, 'SELECT k, v FROM settings');
  const s = {};
  for (const r of rows) s[r.k] = r.v ?? '';
  return s;
}

/** setting with default when empty */
export const get = (s, k, d = '') => (s[k] != null && s[k] !== '' ? String(s[k]) : d);

export const saveSetting = (env, k, v) =>
  run(env, 'INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v);
