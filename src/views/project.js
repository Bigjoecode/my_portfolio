import { html } from '../lib/html.js';
import { all, first, get } from '../lib/db.js';
import { csvList, pairs, rich, projectCategories, mediaUrl, galleryItems } from '../lib/util.js';
import { siteHead, siteNav, siteFooter, icon } from './layout.js';

function embedUrl(v) {
  if (!v) return '';
  let m;
  if ((m = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
  if ((m = v.match(/loom\.com\/(?:share|embed)\/(\w+)/))) return 'https://www.loom.com/embed/' + m[1];
  if ((m = v.match(/vimeo\.com\/(\d+)/))) return 'https://player.vimeo.com/video/' + m[1];
  return '';
}

export function notFoundPage(ctx) {
  return html`${siteHead(ctx, { title: 'Not found', description: 'Page not found', path: ctx.url.pathname })}
<body class="page-404"><div class="nf"><h1>404</h1><p>That page does not exist (yet).</p><a class="btn btn-dark" href="/">Back home</a></div></body></html>`;
}

export async function projectPage(ctx, slug) {
  const { env, s } = ctx;
  const p = await first(env, 'SELECT * FROM projects WHERE slug = ?', slug);
  if (!p || (!p.published && !ctx.user)) return null;

  const cats = projectCategories;
  const metrics = pairs(p.metrics);
  const tech = csvList(p.tech);
  const list = await all(env, 'SELECT id, slug, title FROM projects WHERE published = 1 ORDER BY featured DESC, sort_order ASC, id DESC');
  const idx = list.findIndex((x) => x.id === p.id);
  const next = list.length > 1 ? list[(idx + 1) % list.length] : null;
  const embed = embedUrl(p.video_url);
  const name = get(s, 'full_name');

  const ld = {
    '@context': 'https://schema.org', '@type': 'CreativeWork',
    name: p.title, description: p.summary || '',
    author: { '@type': 'Person', name }, keywords: tech.join(', '),
  };

  const gallery = galleryItems(p.gallery);
  const blocks = [['problem', 'The challenge'], ['solution', 'What I built'], ['results', 'Results & impact']].filter(([k]) => String(p[k] || '').trim());

  return html`${siteHead(ctx, { title: `${p.title} · Case study · ${name}`, description: p.summary || '', path: '/project/' + encodeURIComponent(p.slug), image: p.image ? mediaUrl(p.image) : '', jsonLd: [ld] })}
<body class="case">
${siteNav(ctx, false)}
<header class="case-hero container">
    <a class="back reveal" href="/#work">← All work</a>
    <p class="kicker reveal">${cats[p.category] || ''}${p.year ? ' · ' + p.year : ''}</p>
    <h1 class="case-title split">${p.title}</h1>
    <p class="case-summary reveal">${p.summary}</p>
    <dl class="case-facts reveal">
        ${p.client ? html`<div><dt>Client</dt><dd>${p.client}</dd></div>` : ''}
        ${p.role ? html`<div><dt>Role</dt><dd>${p.role}</dd></div>` : ''}
        ${tech.length ? html`<div><dt>Stack</dt><dd>${tech.slice(0, 6).join(' · ')}</dd></div>` : ''}
        <div class="case-links">
            ${p.live_url ? html`<a class="btn btn-dark" href="${p.live_url}" target="_blank" rel="noopener">Live site ${icon('arrow-ur')}</a>` : ''}
            ${p.repo_url ? html`<a class="btn btn-ghost" href="${p.repo_url}" target="_blank" rel="noopener">${icon('github')} Source</a>` : ''}
        </div>
    </dl>
</header>

<div class="case-cover container reveal">
    ${embed
      ? html`<div class="video"><iframe src="${embed}" title="${p.title} demo" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
      : p.image
        ? html`<img src="${mediaUrl(p.image)}" alt="${p.title}">`
        : html`<div class="work-gen big cat-${p.category}"><span class="wg-title">${p.title}</span></div>`}
</div>

${gallery.length ? html`<section class="container case-gallery"><h2 class="reveal">Screenshots &amp; proof</h2><div class="gal-grid ${gallery.length === 1 ? 'one' : ''}">${gallery.map((g) => html`<figure class="reveal"><a href="${mediaUrl(g.key)}" target="_blank" rel="noopener" title="Open full size"><img src="${mediaUrl(g.key)}" alt="${g.caption || p.title + ' screenshot'}" loading="lazy" decoding="async"></a>${g.caption ? html`<figcaption>${g.caption}</figcaption>` : ''}</figure>`)}</div></section>` : ''}

${metrics.length ? html`<section class="container case-metrics">${metrics.map((m) => html`<div class="reveal"><b>${m.value}</b><span>${m.label}</span></div>`)}</section>` : ''}

<article class="container case-body">
    ${blocks.map(([k, h]) => html`<section class="case-block reveal"><h2>${h}</h2><div class="rich">${rich(p[k])}</div></section>`)}
    ${tech.length ? html`<section class="case-block reveal"><h2>Tools &amp; technologies</h2><ul class="chips light big">${tech.map((t) => html`<li>${t}</li>`)}</ul></section>` : ''}
</article>

${next ? html`<a class="next-project" href="/project/${encodeURIComponent(next.slug)}"><span class="muted">Next project</span><b>${next.title} ${icon('arrow')}</b></a>` : ''}

<section class="contact mini">
    <div class="container contact-mini">
        <h2 class="contact-title split">Want results like these?</h2>
        <a class="btn btn-accent magnetic" href="/#contact">Let's talk <span class="btn-ico">${icon('arrow')}</span></a>
    </div>
</section>
${siteFooter(ctx)}`;
}
