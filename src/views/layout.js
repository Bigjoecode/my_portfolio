import { html, raw } from '../lib/html.js';
import { get } from '../lib/db.js';
import { socials, mediaUrl } from '../lib/util.js';

const ICONS = {
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  brain: '<path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V3H9zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V3h1z"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
  flow: '<rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><path d="M9 6h6M18 9v6"/>',
  spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M5 19l3.5-3.5M15.5 8.5 19 5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-ur': '<path d="M7 17 17 7M8 7h9v9"/>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.3 6.4-1.5 6.4-7A5.4 5.4 0 0 0 20 4.8 5 5 0 0 0 19.9 1S18.7.7 16 2.5a13.4 13.4 0 0 0-7 0C6.3.7 5.1 1 5.1 1A5 5 0 0 0 5 4.8a5.4 5.4 0 0 0-1.5 3.7c0 5.4 3.3 6.6 6.4 7a3.4 3.4 0 0 0-.9 2.6V22"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/>',
  whatsapp: '<path d="M3.5 20.5 4.9 16.4A8.6 8.6 0 1 1 8 19.3z"/><path d="M8.8 8.6c.2 3.2 3.4 6.4 6.6 6.6l1.2-1.5-2.1-1.1-.9.8c-1.1-.5-2.1-1.5-2.6-2.6l.8-.9-1.1-2.1z"/>',
  x: '<path d="M4 4l16 16M20 4 4 20"/>',
  upwork: '<path d="M3 6v6a4 4 0 0 0 8 0V6M11 12c1.5 4 3 6 6 6a4 4 0 0 0 0-8c-3 0-4 3-5 6l-1 6"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  dribbble: '<circle cx="12" cy="12" r="10"/><path d="M8.6 2.7C13 8 15 14 15.5 21.4M2 12c5 0 12-1 17.5-5.5M5 19.5C9 14 15 12.5 22 13.5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m2 7 10 6 10-6"/>',
  download: '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
};

export const icon = (name) =>
  raw(`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`);

function safeColor(c) {
  return /^#[0-9a-f]{6}$/i.test(c) ? c : '#1e3a8a';
}

export function siteHead(ctx, { title, description, path = '/', image = '', jsonLd = [] }) {
  const s = ctx.s;
  const origin = ctx.url.origin;
  const canonical = origin + path;
  const og = image ? (/^https?:/i.test(image) ? image : origin + image) : '';
  const accent = safeColor(get(s, 'accent', '#1e3a8a'));
  const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0a1530"/><path d="M16 5c1 6 5 10 11 11-6 1-10 5-11 11-1-6-5-10-11-11 6-1 10-5 11-11z" fill="#8ab4ff"/></svg>`;
  // JSON-LD: escape "<" so content can never close the script tag
  const ld = jsonLd.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  return html`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#e3e6ec">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
${og ? html`<meta property="og:image" content="${og}"><meta name="twitter:image" content="${og}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(fav)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="/assets/css/style.css?v=${ctx.env.ASSET_VERSION || '1'}">
<style>:root{--accent:${accent}}</style>
${raw(ld)}
</head>`;
}

export function siteNav(ctx, home = true) {
  const s = ctx.s;
  const prefix = home ? '' : '/';
  const links = [['Work', '#work'], ['Expertise', '#expertise'], ['Experience', '#experience'], ['About', '#about'], ['Contact', '#contact']];
  const soc = socials(s);
  return html`
<header class="nav" id="nav">
    <a class="logo" href="/" aria-label="Home"><span class="logo-star">✦</span>${get(s, 'brand', 'Portfolio')}</a>
    <nav class="nav-links" aria-label="Primary">
        ${links.map(([l, h]) => html`<a href="${prefix + h}">${l}</a>`)}
    </nav>
    <div class="nav-right">
        <div class="pill-glass time-pill" data-tz="${get(s, 'timezone', 'UTC')}">
            <span class="muted">Local time</span> <b class="js-time">--:--</b> <span class="dot">·</span> <b class="js-date"></b>
        </div>
        <button class="pill-glass menu-btn" id="menuBtn" aria-expanded="false" aria-controls="overlay"><span class="burger"><i></i><i></i></span> MENU</button>
    </div>
</header>
<div class="overlay" id="overlay" aria-hidden="true">
    <div class="overlay-inner">
        <nav>
            ${links.map(([l, h], i) => html`<a href="${prefix + h}" data-close><small>0${i + 1}</small>${l}</a>`)}
        </nav>
        <div class="overlay-side">
            <p class="muted">Get in touch</p>
            <a class="big-link" href="mailto:${get(s, 'email')}">${get(s, 'email')}</a>
            <div class="socials">
                ${soc.map((x) => html`<a href="${x.url}" target="_blank" rel="noopener" aria-label="${x.label}">${icon(x.key)}</a>`)}
            </div>
            ${get(s, 'resume') ? html`<a class="btn btn-light" href="${mediaUrl(get(s, 'resume'))}" target="_blank">${icon('download')} Download CV</a>` : ''}
        </div>
    </div>
</div>`;
}

// Floating WhatsApp button, shown when a WhatsApp link is set in Admin → Profile
function waFloat(s) {
  const url = get(s, 'social_whatsapp');
  if (!/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(url)) return '';
  const msg = encodeURIComponent("Hi Joe, I found your portfolio and I'd like to talk about a role/project.");
  const href = url + (url.includes('?') ? '&' : '?') + 'text=' + msg;
  return html`<a class="wa-float" href="${href}" target="_blank" rel="noopener" aria-label="Chat with me on WhatsApp"><span class="wa-label">Chat on WhatsApp</span><span class="wa-btn">${icon('whatsapp')}</span></a>`;
}

export function siteFooter(ctx) {
  const s = ctx.s;
  const brand = get(s, 'brand', 'Portfolio');
  return html`
<footer class="footer">
    <div class="container footer-top">
        <div>
            <a class="logo" href="/"><span class="logo-star">✦</span>${brand}</a>
            <p class="muted">${get(s, 'role_line')}</p>
        </div>
        <div class="socials">
            ${socials(s).map((x) => html`<a href="${x.url}" target="_blank" rel="noopener" aria-label="${x.label}">${icon(x.key)}</a>`)}
        </div>
    </div>
    <div class="footer-word" aria-hidden="true" style="--n:${Math.max(4, brand.length)}">${brand}</div>
    <div class="container footer-bottom">
        <span>© ${new Date().getFullYear()} ${get(s, 'full_name')}. Built from scratch, no page builder.</span>
        <a href="#top" class="muted">Back to top ↑</a>
    </div>
</footer>
${waFloat(s)}
<div class="cursor" aria-hidden="true"></div>
<script src="/assets/js/main.js?v=${ctx.env.ASSET_VERSION || '1'}" defer></script>
</body>
</html>`;
}
