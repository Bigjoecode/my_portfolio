import { page, json, redirect, html } from './lib/html.js';
import { loadSettings, first, run, get } from './lib/db.js';
import { getSession, parseCookies, cookie, sameOrigin, clientIp } from './lib/auth.js';
import { serveMedia } from './lib/media.js';
import { notifyNewMessage } from './lib/notify.js';
import { homePage } from './views/home.js';
import { projectPage, notFoundPage } from './views/project.js';
import * as A from './views/admin/pages.js';
import { manage } from './views/admin/manage.js';

const ADMIN_HEADERS = {
  'cache-control': 'no-store',
  'x-frame-options': 'DENY',
  'x-robots-tag': 'noindex, nofollow',
};

function makeCtx(request, env, waitUntil) {
  const url = new URL(request.url);
  const cookies = [];
  const c = parseCookies(request);
  let flash = null;
  try {
    flash = c.flash ? JSON.parse(c.flash) : null;
  } catch {}
  let formP = null;
  return {
    req: request, env, url, waitUntil, cookies, s: {}, user: null, session: null,
    form: () => (formP ||= request.formData()),
    pending: null,
    setFlash(msg, type = 'ok') {
      this.pending = { msg, type };
    },
    takeFlash() {
      if (this.pending) {
        const p = this.pending;
        this.pending = null;
        return p;
      }
      if (!flash) return null;
      cookies.push(cookie('flash', '', { maxAge: 0, path: '/admin' }));
      const f = flash;
      flash = null;
      return f;
    },
  };
}

function finalize(ctx, res, extra = {}) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  // a flash not shown on this page is carried to the next one
  if (ctx.pending) ctx.cookies.push(cookie('flash', JSON.stringify(ctx.pending), { maxAge: 60, path: '/admin' }));
  for (const c of ctx.cookies) h.append('set-cookie', c);
  return new Response(res.body, { status: res.status, headers: h });
}

async function contact(ctx) {
  const { env, req } = ctx;
  if (!sameOrigin(req)) return json({ ok: false, message: 'Invalid request.' }, 403);
  const f = await ctx.form();
  const val = (k) => String(f.get(k) || '').trim();
  // Honeypot or submitted in < 3 s: pretend success
  if (val('website') || Math.floor(Date.now() / 1000) - (parseInt(val('_t'), 10) || 0) < 3) {
    return json({ ok: true, message: 'Thanks! Your message has been sent.' });
  }
  const name = val('name'), email = val('email'), company = val('company'), topic = val('topic'), message = val('message');
  if (!name || name.length > 160) return json({ ok: false, message: 'Please enter your name.' }, 422);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json({ ok: false, message: 'Please enter a valid email address.' }, 422);
  if (message.length < 10 || message.length > 5000) return json({ ok: false, message: 'Please write a message (at least 10 characters).' }, 422);
  const ip = clientIp(req);
  const recent = (await first(env, "SELECT COUNT(*) AS n FROM messages WHERE ip = ? AND created_at > datetime('now','-10 minutes')", ip))?.n || 0;
  if (recent >= 3) return json({ ok: false, message: 'You have sent several messages already. Please try again in a few minutes.' }, 429);
  await run(env, 'INSERT INTO messages (name, email, company, topic, message, ip) VALUES (?,?,?,?,?,?)', name, email, company.slice(0, 200), topic.slice(0, 120), message, ip);
  const job = notifyNewMessage(env, { name, email, company: company.slice(0, 200), topic: topic.slice(0, 120), message }, ctx.url.origin).catch((e) => console.error('notify', e));
  if (ctx.waitUntil) ctx.waitUntil(job); else await job;
  return json({ ok: true, message: `Thanks ${name}! Your message is in. I'll get back to you soon.` });
}

async function sitemap(ctx) {
  const o = ctx.url.origin;
  const rows = (await ctx.env.DB.prepare('SELECT slug, COALESCE(updated_at, created_at) AS d FROM projects WHERE published = 1').all()).results || [];
  const urls = [`<url><loc>${o}/</loc></url>`, ...rows.map((r) => `<url><loc>${o}/project/${encodeURIComponent(r.slug)}</loc><lastmod>${String(r.d).slice(0, 10)}</lastmod></url>`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

async function adminRoute(ctx, parts) {
  const { req } = ctx;
  const sub = parts[1] || '';

  // Public admin routes
  if (sub === 'login') return A.login(ctx);
  if (sub === 'setup') return A.setup(ctx);

  if (!ctx.user) return redirect('/admin/login');

  // Every state-changing request must come from our own pages and carry the session's CSRF token
  if (req.method === 'POST') {
    const f = await ctx.form();
    if (!sameOrigin(req) || f.get('_csrf') !== ctx.session.csrf) {
      return page('Session expired. Go back, refresh the page and try again.', 419);
    }
  }

  if (sub === '') return A.dashboard(ctx);
  if (sub === 'logout') return req.method === 'POST' ? A.logout(ctx) : redirect('/admin');
  if (sub === 'profile') return A.profile(ctx);
  if (sub === 'account') return A.account(ctx);
  if (sub === 'messages') return A.messages(ctx, parts[2] ? parseInt(parts[2], 10) || 0 : 0);
  if (sub === 'manage' && parts[2]) {
    const key = parts[2];
    const third = parts[3] || '';
    if (third === 'new') return manage(ctx, key, 'new', 0);
    if (/^\d+$/.test(third)) return manage(ctx, key, 'edit', parseInt(third, 10));
    if (third === '') return manage(ctx, key, 'list', 0);
  }
  return null;
}

export async function handle(request, env, waitUntil) {
  const ctx = makeCtx(request, env, waitUntil);
  const { url } = ctx;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean);

  try {
    if (parts[0] === 'media' && parts[1]) return await serveMedia(env, decodeURIComponent(parts[1]), { waitUntil });
    if (path === '/api/contact' && request.method === 'POST') return finalize(ctx, await contact(ctx));
    if (path === '/robots.txt') return new Response(`User-agent: *\nDisallow: /admin\nSitemap: ${url.origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
    if (path === '/sitemap.xml') return await sitemap(ctx);

    ctx.s = await loadSettings(env);
    ctx.session = await getSession(env, request);
    ctx.user = ctx.session;

    if (parts[0] === 'admin') {
      const body = await adminRoute(ctx, parts);
      if (body instanceof Response) return finalize(ctx, body, ADMIN_HEADERS);
      if (body == null) return finalize(ctx, page(notFoundPage(ctx), 404), ADMIN_HEADERS);
      return finalize(ctx, page(body), ADMIN_HEADERS);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

    if (path === '/' || path === '/index.php') return finalize(ctx, page(await homePage(ctx), 200, { 'cache-control': 'public, max-age=0, s-maxage=60' }));
    if (parts[0] === 'project' && parts[1]) {
      const body = await projectPage(ctx, decodeURIComponent(parts[1]));
      return finalize(ctx, body ? page(body) : page(notFoundPage(ctx), 404));
    }
    if (path === '/project.php' && url.searchParams.get('slug')) return redirect('/project/' + encodeURIComponent(url.searchParams.get('slug')), 301);

    return finalize(ctx, page(notFoundPage(ctx), 404));
  } catch (e) {
    if (/no such table/i.test(String(e?.message))) {
      return page(html`<h1>Database not initialised</h1><p>Run the D1 migrations: <code>npm run db:migrate</code></p>`, 500);
    }
    console.error(e);
    return page('Something went wrong.', 500);
  }
}
