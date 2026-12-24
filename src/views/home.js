import { html, raw } from '../lib/html.js';
import { all, get } from '../lib/db.js';
import { csvList, pairs, rich, projectCategories, socials, mediaUrl } from '../lib/util.js';
import { siteHead, siteNav, siteFooter, icon } from './layout.js';

const CAT_ICON = { 'ai-automation': 'flow', 'full-stack': 'code', seo: 'chart', mobile: 'phone', software: 'cube' };
const KINDS = { work: 'Experience', milestone: 'Milestones', certification: 'Certifications', education: 'Education' };
const TOPICS = ['Full-time role', 'Remote role', 'Contract / freelance', 'AI automation project', 'Just saying hi'];

export async function homePage(ctx) {
  const { env, s } = ctx;
  const [projects, services, experiences, skillsRows, testimonials] = await Promise.all([
    all(env, 'SELECT * FROM projects WHERE published = 1 ORDER BY featured DESC, sort_order ASC, id DESC'),
    all(env, 'SELECT * FROM services ORDER BY sort_order ASC, id ASC'),
    all(env, 'SELECT * FROM experiences ORDER BY sort_order ASC, id DESC'),
    all(env, 'SELECT * FROM skills ORDER BY sort_order ASC, level DESC'),
    all(env, 'SELECT * FROM testimonials ORDER BY sort_order ASC, id DESC'),
  ]);

  const skills = {};
  for (const r of skillsRows) (skills[r.category || 'Other'] ||= []).push(r);

  const cats = projectCategories;
  const usedCats = new Set(projects.map((p) => p.category));
  const name = get(s, 'full_name', 'Your Name');
  const brand = get(s, 'brand', 'Portfolio');
  const role = get(s, 'role_line');
  const photo = get(s, 'photo');
  const resume = get(s, 'resume');
  const aboutPhoto = get(s, 'about_photo') || photo;
  const tools = csvList(get(s, 'trusted_by'));
  const cards = pairs(get(s, 'hero_cards'));
  const title = get(s, 'seo_title', `${name} · ${role}`);
  const desc = get(s, 'seo_description', get(s, 'intro'));
  const soc = socials(s);

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: role,
    description: get(s, 'intro'),
    url: ctx.url.origin + '/',
    ...(get(s, 'email') ? { email: 'mailto:' + get(s, 'email') } : {}),
    ...(photo ? { image: ctx.url.origin + mediaUrl(photo) } : {}),
    ...(soc.length ? { sameAs: soc.map((x) => x.url) } : {}),
    knowsAbout: [...new Set([...services.map((x) => x.title), ...skillsRows.map((x) => x.name)])],
  };

  const presentKinds = new Set(experiences.map((x) => x.kind));
  const silhouette = raw(`<svg viewBox="0 0 400 520" class="silhouette" role="img" aria-label="Portrait placeholder"><defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1c2740"/><stop offset="1" stop-color="#070d1c"/></linearGradient><radialGradient id="rim" cx=".7" cy=".3" r=".8"><stop offset="0" stop-color="var(--accent)" stop-opacity=".55"/><stop offset=".6" stop-color="var(--accent)" stop-opacity="0"/></radialGradient></defs><path fill="url(#sg)" d="M200 40c58 0 98 44 98 108 0 44-18 80-44 100l-4 26c64 14 118 50 140 110 6 18 10 40 10 60v76H0v-76c0-20 4-42 10-60 22-60 76-96 140-110l-4-26c-26-20-44-56-44-100 0-64 40-108 98-108z"/><path fill="url(#rim)" d="M200 40c58 0 98 44 98 108 0 44-18 80-44 100l-4 26c64 14 118 50 140 110 6 18 10 40 10 60v76H0v-76c0-20 4-42 10-60 22-60 76-96 140-110l-4-26c-26-20-44-56-44-100 0-64 40-108 98-108z"/></svg>`);

  const stats = [1, 2, 3, 4].map((i) => ({ v: get(s, `stat_${i}_value`), l: get(s, `stat_${i}_label`) })).filter((x) => x.v);

  return html`${siteHead(ctx, { title, description: desc, path: '/', image: photo ? mediaUrl(photo) : '', jsonLd: [person] })}
<body class="is-loading">
<div class="loader" aria-hidden="true"><span class="logo-star">✦</span><span class="loader-name">${brand}</span></div>
${siteNav(ctx, true)}

<section class="hero${photo ? ' has-photo' : ''}" id="top">
    <div class="hero-bg" aria-hidden="true"><div class="blob blob-1"></div><div class="blob blob-2"></div><div class="ring"></div></div>
    <div class="hero-portrait" aria-hidden="${photo ? 'false' : 'true'}">
        ${photo ? html`<img src="${mediaUrl(photo)}" alt="Portrait of ${name}" fetchpriority="high">` : silhouette}
    </div>
    <div class="hero-word" aria-hidden="true"><span style="--n:${Math.max(4, brand.length)}">${brand.toUpperCase()}</span></div>

    <div class="hero-inner">
        <div class="hero-left">
            ${photo ? html`<span class="hero-avatar reveal"><img src="${mediaUrl(photo)}" alt="" width="84" height="84"></span>` : ''}
            <p class="eyebrow reveal"><span class="live-dot"></span>${get(s, 'eyebrow')}</p>
            <h1 class="hero-title split">${get(s, 'headline')}</h1>
            <p class="hero-intro reveal">${get(s, 'intro')}</p>
            <div class="proof reveal"><span class="stars" aria-label="5 stars">★★★★★</span><span>${get(s, 'rating_text')}</span></div>
            <div class="cta-row reveal">
                <a href="#contact" class="btn btn-dark magnetic">Let's Talk <span class="btn-ico">${icon('arrow')}</span></a>
                <a href="#work" class="btn btn-ghost magnetic">View Work</a>
                ${resume ? html`<a href="${mediaUrl(resume)}" class="btn btn-ghost magnetic" target="_blank">${icon('download')} CV</a>` : ''}
            </div>
        </div>

        <aside class="hero-right">
            ${cards.length ? html`
            <div class="glass-card reveal" id="heroCard">
                <div class="gc-thumb"><span class="logo-star">✦</span></div>
                <div class="gc-body">
                    ${cards.map((c, i) => html`<div class="gc-slide ${i === 0 ? 'on' : ''}"><small>${c.label}</small><b>${c.value}</b></div>`)}
                    <div class="gc-foot">
                        <div class="gc-dots">${cards.map((c, i) => html`<i class="${i === 0 ? 'on' : ''}"></i>`)}</div>
                        <div class="gc-arrows">
                            <button class="gc-prev" aria-label="Previous">${icon('arrow')}</button>
                            <button class="gc-next" aria-label="Next">${icon('arrow')}</button>
                        </div>
                    </div>
                </div>
            </div>` : ''}
            ${tools.length ? html`<div class="trusted reveal"><p>Ships with</p><ul>${tools.slice(0, 8).map((t) => html`<li><span class="tdot"></span>${t}</li>`)}</ul></div>` : ''}
            ${get(s, 'availability') ? html`<div class="avail reveal"><span class="live-dot"></span>${get(s, 'availability')} · ${get(s, 'location')}</div>` : ''}
        </aside>
    </div>
    <a href="#stats" class="scroll-hint" aria-label="Scroll down"><span></span></a>
</section>

${tools.length ? html`<div class="marquee" aria-hidden="true"><div class="marquee-track">${[0, 1].map(() => tools.map((t) => html`<span>${t}</span><i>✦</i>`))}</div></div>` : ''}

<div class="dark">
<section class="stats container" id="stats">
    ${stats.map((x) => html`<div class="stat reveal"><b class="count" data-count="${x.v}">${x.v}</b><span>${x.l}</span></div>`)}
</section>

${services.length ? html`
<section class="section container" id="expertise">
    <div class="section-head">
        <p class="kicker reveal">01 — Expertise</p>
        <h2 class="section-title split">One engineer. The whole stack, from AI agents to app stores.</h2>
    </div>
    <div class="services">
        ${services.map((x, i) => html`
            <article class="service spot reveal" style="--d:${i * 60}ms">
                <div class="service-top"><span class="service-ico">${icon(x.icon || 'spark')}</span><span class="service-n">0${i + 1}</span></div>
                <h3>${x.title}</h3>
                ${x.tagline ? html`<p class="service-tag">${x.tagline}</p>` : ''}
                <p>${x.description}</p>
                <ul class="chips">${csvList(x.tools).map((t) => html`<li>${t}</li>`)}</ul>
            </article>`)}
    </div>
</section>` : ''}

<section class="section container flow-section" id="automation">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">02 — How I automate</p>
            <h2 class="section-title split">Workflows that think, decide and act while your team sleeps.</h2>
        </div>
        <p class="section-sub reveal">A live view of a typical AI automation I build in <b>n8n</b>, <b>Make</b> or <b>Zapier</b>: an event comes in, an LLM agent reasons over it, and the right systems update automatically, with retries, logging and human-in-the-loop where it matters.</p>
    </div>
    <div class="flow reveal" id="flow">
        <svg class="flow-lines" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">
            <path id="e1" d="M120 210 C 260 210, 300 210, 440 210"/>
            <path id="e2" d="M540 210 C 680 210, 700 80, 840 80"/>
            <path id="e3" d="M540 210 C 680 210, 700 210, 840 210"/>
            <path id="e4" d="M540 210 C 680 210, 700 340, 840 340"/>
        </svg>
        <div class="node n-trigger" style="--x:2%;--y:210" data-step="0"><span class="node-ico">${icon('bolt')}</span><div><small>Trigger</small><b>New lead · Webhook</b></div></div>
        <div class="node n-ai" style="--x:37%;--y:210" data-step="1"><span class="node-ico">${icon('brain')}</span><div><small>AI Agent</small><b>Qualify · Enrich · Score</b></div><span class="node-pulse"></span></div>
        <div class="node" style="--x:79%;--y:80" data-step="2"><span class="node-ico">${icon('cube')}</span><div><small>CRM</small><b>Create deal</b></div></div>
        <div class="node" style="--x:79%;--y:210" data-step="2"><span class="node-ico">${icon('mail')}</span><div><small>Email</small><b>Personalised reply</b></div></div>
        <div class="node" style="--x:79%;--y:340" data-step="2"><span class="node-ico">${icon('flow')}</span><div><small>Slack</small><b>Alert sales rep</b></div></div>
        <div class="flow-log" aria-live="off"><div class="flow-log-head"><span></span><span></span><span></span> execution.log</div><pre id="flowLog"></pre></div>
    </div>
</section>

${projects.length ? html`
<section class="section container" id="work">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">03 — Selected work</p>
            <h2 class="section-title split">Outcomes, not just outputs.</h2>
        </div>
        <div class="filters reveal" role="tablist">
            <button class="on" data-filter="all">All <sup>${projects.length}</sup></button>
            ${Object.entries(cats).filter(([k]) => usedCats.has(k)).map(([k, l]) => html`<button data-filter="${k}">${l}</button>`)}
        </div>
    </div>
    <div class="work-grid">
        ${projects.map((p) => {
          const metrics = pairs(p.metrics).slice(0, 3);
          return html`
            <a class="work-card reveal ${p.featured ? 'featured' : ''}" href="/project/${encodeURIComponent(p.slug)}" data-cat="${p.category}">
                <div class="work-media">
                    ${p.image
                      ? html`<img src="${mediaUrl(p.image)}" alt="${p.title}" loading="lazy" decoding="async">`
                      : html`<div class="work-gen cat-${p.category}"><span class="wg-ico">${icon(CAT_ICON[p.category] || 'spark')}</span><span class="wg-title">${p.title}</span></div>`}
                    <span class="work-cat">${cats[p.category] || p.category}</span>
                    <span class="work-go">${icon('arrow-ur')}</span>
                </div>
                <div class="work-body">
                    <div class="work-meta"><span>${p.client}</span><span>${p.year}</span></div>
                    <h3>${p.title}</h3>
                    <p>${p.summary}</p>
                    ${metrics.length ? html`<dl class="metrics">${metrics.map((m) => html`<div><dt>${m.label}</dt><dd>${m.value}</dd></div>`)}</dl>` : ''}
                </div>
            </a>`;
        })}
    </div>
</section>` : ''}
</div>

${experiences.length ? html`
<section class="section container" id="experience">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">04 — Journey</p>
            <h2 class="section-title split">Experience &amp; milestones</h2>
        </div>
        <div class="filters light reveal">
            <button class="on" data-tl="all">All</button>
            ${Object.entries(KINDS).filter(([k]) => presentKinds.has(k)).map(([k, l]) => html`<button data-tl="${k}">${l}</button>`)}
        </div>
    </div>
    <ol class="timeline">
        ${experiences.map((x) => html`
            <li class="tl-item reveal" data-kind="${x.kind}">
                <div class="tl-when">${x.period}</div>
                <div class="tl-dot"><span class="tl-kind k-${x.kind}"></span></div>
                <div class="tl-body">
                    <span class="tl-label">${KINDS[x.kind] || x.kind}</span>
                    <h3>${x.title}${x.org ? html` <span>· ${x.org}</span>` : ''}</h3>
                    ${x.location ? html`<p class="muted small">${x.location}</p>` : ''}
                    <div class="rich">${rich(x.description)}</div>
                    ${x.tags ? html`<ul class="chips light">${csvList(x.tags).map((t) => html`<li>${t}</li>`)}</ul>` : ''}
                    ${x.link ? html`<a class="tl-link" href="${x.link}" target="_blank" rel="noopener">View ${icon('arrow-ur')}</a>` : ''}
                </div>
            </li>`)}
    </ol>
</section>` : ''}

${Object.keys(skills).length ? html`
<section class="section container" id="skills">
    <div class="section-head">
        <p class="kicker reveal">05 — Toolkit</p>
        <h2 class="section-title split">Skills I use every week</h2>
    </div>
    <div class="skills">
        ${Object.entries(skills).map(([group, list]) => html`
            <div class="skill-group reveal">
                <h3>${group}</h3>
                ${list.map((k) => html`<div class="skill"><div class="skill-row"><span>${k.name}</span><small>${Number(k.level) || 0}%</small></div><div class="bar"><i style="--w:${Number(k.level) || 0}%"></i></div></div>`)}
            </div>`)}
    </div>
</section>` : ''}

${testimonials.length ? html`
<section class="section testimonials" id="testimonials">
    <div class="container">
        <p class="kicker reveal">06 — Kind words</p>
        <div class="t-track">
            ${testimonials.map((t) => html`
                <figure class="t-card reveal">
                    <blockquote>“${t.quote}”</blockquote>
                    <figcaption>
                        ${t.avatar ? html`<img src="${mediaUrl(t.avatar)}" alt="" loading="lazy">` : html`<span class="t-av">${String(t.name).slice(0, 1)}</span>`}
                        <div><b>${t.name}</b><small>${[t.role, t.company].filter(Boolean).join(' · ')}</small></div>
                    </figcaption>
                </figure>`)}
        </div>
    </div>
</section>` : ''}

<section class="section container about" id="about">
    <div class="about-photo reveal">
        ${aboutPhoto ? html`<img src="${mediaUrl(aboutPhoto)}" alt="${name}" loading="lazy">` : html`<div class="about-ph"><span>${name.slice(0, 1)}</span></div>`}
        <div class="about-badge"><span class="live-dot"></span>${get(s, 'availability', 'Open to opportunities')}</div>
    </div>
    <div class="about-text">
        <p class="kicker reveal">About</p>
        <h2 class="section-title split">Hi, I'm ${name}.</h2>
        <div class="rich lead reveal">${rich(get(s, 'about'))}</div>
        <dl class="facts reveal">
            <div><dt>Based in</dt><dd>${get(s, 'location')}</dd></div>
            <div><dt>Focus</dt><dd>${role}</dd></div>
            <div><dt>Open to</dt><dd>Full-time · Contract · Remote</dd></div>
        </dl>
        <div class="cta-row reveal">
            <a href="#contact" class="btn btn-dark magnetic">Hire me <span class="btn-ico">${icon('arrow')}</span></a>
            ${resume ? html`<a href="${mediaUrl(resume)}" target="_blank" class="btn btn-ghost magnetic">${icon('download')} Download CV</a>` : ''}
        </div>
    </div>
</section>

<section class="contact" id="contact">
    <div class="contact-glow" aria-hidden="true"></div>
    <div class="container contact-grid">
        <div>
            <p class="kicker reveal">Contact</p>
            <h2 class="contact-title split">${get(s, 'cta_title', "Let's work together.")}</h2>
            <p class="reveal muted-light">Hiring for an AI / automation, full-stack, SEO or mobile role? Tell me about it. I usually reply within 24 hours.</p>
            <a class="contact-mail reveal" href="mailto:${get(s, 'email')}">${icon('mail')} ${get(s, 'email')}</a>
            <div class="socials reveal">${soc.map((x) => html`<a href="${x.url}" target="_blank" rel="noopener" aria-label="${x.label}">${icon(x.key)}</a>`)}</div>
        </div>
        <form class="contact-form reveal" id="contactForm" action="/api/contact" method="post" novalidate>
            <input type="hidden" name="_t" value="${Math.floor(Date.now() / 1000)}">
            <div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
            <div class="fg"><input name="name" id="cn" required placeholder=" " maxlength="160"><label for="cn">Your name</label></div>
            <div class="fg"><input name="email" id="ce" type="email" required placeholder=" " maxlength="200"><label for="ce">Email</label></div>
            <div class="fg"><input name="company" id="cc" placeholder=" " maxlength="200"><label for="cc">Company (optional)</label></div>
            <div class="topics" role="radiogroup" aria-label="Topic">
                ${TOPICS.map((tp, i) => html`<label><input type="radio" name="topic" value="${tp}" ${i === 0 ? raw('checked') : ''}><span>${tp}</span></label>`)}
            </div>
            <div class="fg"><textarea name="message" id="cm" required placeholder=" " rows="4" maxlength="5000"></textarea><label for="cm">Tell me about the role or project</label></div>
            <button class="btn btn-accent btn-block magnetic" type="submit">Send message <span class="btn-ico">${icon('arrow')}</span></button>
            <p class="form-status" role="status" aria-live="polite"></p>
        </form>
    </div>
</section>
${siteFooter(ctx)}`;
}
