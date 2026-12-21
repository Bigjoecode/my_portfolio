import { html, raw } from '../../lib/html.js';
import { first, get } from '../../lib/db.js';
import { entities } from '../../entities.js';

const FONTS = html`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">`;

export const csrfField = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.session?.csrf || ''}">`;

export function authShell(ctx, title, body) {
  return html`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${title}</title>${FONTS}<link rel="stylesheet" href="/assets/admin/admin.css?v=${ctx.env.ASSET_VERSION || '1'}"></head>
<body class="auth-page">${body}</body></html>`;
}

export async function adminPage(ctx, title, active, body) {
  const unread = (await first(ctx.env, 'SELECT COUNT(*) AS n FROM messages WHERE is_read = 0'))?.n || 0;
  const nav = [['dashboard', 'Dashboard', '/admin', '⌂'], ['profile', 'Profile & Site', '/admin/profile', '☺']];
  for (const [k, ent] of Object.entries(entities)) nav.push([k, ent.label, '/admin/manage/' + k, ent.icon]);
  nav.push(['messages', 'Messages', '/admin/messages', '✉', unread]);
  nav.push(['account', 'Account', '/admin/account', '⚿']);
  const f = ctx.takeFlash();

  return html`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${title} · Admin</title>
${FONTS}
<link rel="stylesheet" href="/assets/admin/admin.css?v=${ctx.env.ASSET_VERSION || '1'}">
</head>
<body class="admin">
<aside class="side" id="side">
    <a class="side-logo" href="/admin"><span class="star">✦</span> ${get(ctx.s, 'brand', 'Portfolio')}</a>
    <nav>
        ${nav.map(([k, label, href, ic, badge]) => html`<a href="${href}" class="${k === active ? 'on' : ''}"><i>${ic}</i><span>${label}${badge ? html` <b class="badge">${badge}</b>` : ''}</span></a>`)}
    </nav>
    <div class="side-foot">
        <a href="/" target="_blank">↗ View site</a>
        <form method="post" action="/admin/logout">${csrfField(ctx)}<button>Log out</button></form>
    </div>
</aside>
<main class="main">
    <header class="top">
        <button class="burger" type="button" id="burger" aria-label="Menu">☰</button>
        <h1>${title}</h1>
    </header>
    ${f ? html`<div class="alert alert-${f.type}">${f.msg}</div>` : ''}
    ${body}
</main>
<script src="/assets/admin/admin.js?v=${ctx.env.ASSET_VERSION || '1'}" defer></script>
</body>
</html>`;
}

export { raw };
