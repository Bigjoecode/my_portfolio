import { first, run } from './db.js';

const enc = new TextEncoder();
const ITER = 100000; // Workers' PBKDF2 maximum

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function randomToken(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await pbkdf2(password, salt, ITER);
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(bits)}`;
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function verifyPassword(password, stored) {
  const [alg, iter, salt, hash] = String(stored).split('$');
  if (alg !== 'pbkdf2') return false;
  const bits = await pbkdf2(password, unb64(salt), Number(iter));
  return safeEqual(b64(bits), hash);
}

export async function sha256(s) {
  return b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

/* ---------- cookies ---------- */
export function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function cookie(name, value, { maxAge, httpOnly = true, path = '/' } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=${path}; SameSite=Lax; Secure`;
  if (httpOnly) c += '; HttpOnly';
  if (maxAge != null) c += `; Max-Age=${maxAge}`;
  return c;
}

/* ---------- sessions ---------- */
const SESSION_TTL = 60 * 60 * 8; // 8 hours

export async function createSession(env, userId) {
  const token = randomToken();
  const csrf = randomToken(16);
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  await run(env, 'DELETE FROM sessions WHERE expires_at < ?', Math.floor(Date.now() / 1000));
  await run(env, 'INSERT INTO sessions (token_hash, user_id, csrf, expires_at) VALUES (?, ?, ?, ?)', await sha256(token), userId, csrf, exp);
  return { token, maxAge: SESSION_TTL };
}

export async function getSession(env, req) {
  const token = parseCookies(req).sess;
  if (!token) return null;
  const row = await first(
    env,
    `SELECT s.token_hash, s.csrf, s.expires_at, u.id AS user_id, u.username
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`,
    await sha256(token),
    Math.floor(Date.now() / 1000)
  );
  return row || null;
}

export async function destroySession(env, req) {
  const token = parseCookies(req).sess;
  if (token) await run(env, 'DELETE FROM sessions WHERE token_hash = ?', await sha256(token));
}

/** Reject cross-site form posts. */
export function sameOrigin(req) {
  const origin = req.headers.get('origin');
  const host = new URL(req.url).host;
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const ref = req.headers.get('referer');
  if (ref) {
    try {
      return new URL(ref).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

export const clientIp = (req) => (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '0.0.0.0').slice(0, 64);
