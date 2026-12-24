// Admin: login, setup, dashboard, profile, messages, account
import { html, raw, redirect } from '../../lib/html.js';
import { all, first, run, get, saveSetting } from '../../lib/db.js';
import { hashPassword, verifyPassword, createSession, destroySession, cookie, clientIp } from '../../lib/auth.js';
import { storeUpload, deleteUpload } from '../../lib/media.js';
import { mediaUrl, truncate, fmtDate, normalizeUrl } from '../../lib/util.js';
import { entities } from '../../entities.js';
import { adminPage, authShell, csrfField } from './layout.js';

const USER_RE = /^[A-Za-z0-9_.-]{3,40}$/;

/* ---------------- Setup (first admin) ---------------- */
export async function setup(ctx) {
  const { env, req } = ctx;
  const count = (await first(env, 'SELECT COUNT(*) AS n FROM users'))?.n || 0;
  if (count > 0) {
    return authShell(ctx, 'Setup', html`<div class="auth-card"><div class="auth-logo"><span class="star">✦</span> Setup</div><p>The site is already set up. The setup page is locked.</p><a class="btn btn-primary" href="/admin/login">Go to login</a></div>`);
  }
  if (!env.SETUP_KEY) {
    return authShell(ctx, 'Setup', html`<div class="auth-card"><div class="auth-logo"><span class="star">✦</span> Setup</div><p>Set a <code>SETUP_KEY</code> secret for this Pages project first, then reload this page.</p></div>`);
  }
  let errors = [];
  let form = {};
  if (req.method === 'POST') {
    form = Object.fromEntries(await ctx.form());
    const user = String(form.username || '').trim();
    const pass = String(form.password || '');
    if (String(form.setup_key || '') !== env.SETUP_KEY) errors.push('Setup key is incorrect.');
    if (!USER_RE.test(user)) errors.push('Username must be 3-40 characters: letters, numbers, dot, dash or underscore.');
    if (pass.length < 10) errors.push('Password must be at least 10 characters.');
    if (!errors.length) {
      await run(env, 'INSERT INTO users (username, password_hash) VALUES (?, ?)', user, await hashPassword(pass));
      if (String(form.full_name || '').trim()) await saveSetting(env, 'full_name', String(form.full_name).trim());
      return redirect('/admin/login?setup=1');
    }
  }
  return authShell(ctx, 'Setup', html`
<form class="auth-card form" method="post">
    <div class="auth-logo"><span class="star">✦</span> Portfolio setup</div>
    <h1>Create your admin</h1>
    ${errors.map((e) => html`<div class="alert alert-err">${e}</div>`)}
    <label>Setup key<input name="setup_key" type="password" required autocomplete="off"></label>
    <label>Your full name<input name="full_name" value="${form.full_name || ''}"></label>
    <label>Admin username<input name="username" required value="${form.username || 'admin'}"></label>
    <label>Admin password<input type="password" name="password" required minlength="10" autocomplete="new-password"></label>
    <button class="btn btn-primary btn-block">Create admin</button>
</form>`);
}

/* ---------------- Login / logout ---------------- */
export async function login(ctx) {
  const { env, req, url } = ctx;
  if (ctx.user) return redirect('/admin');
  if ((await first(env, 'SELECT COUNT(*) AS n FROM users'))?.n === 0) return redirect('/admin/setup');
  let error = '';
  if (req.method === 'POST') {
    const f = await ctx.form();
    const ip = clientIp(req);
    await run(env, "DELETE FROM login_attempts WHERE attempted_at < datetime('now','-1 day')");
    const recent = (await first(env, "SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND attempted_at > datetime('now','-15 minutes')", ip))?.n || 0;
    if (recent >= 5) {
      error = 'Too many attempts. Please wait 15 minutes and try again.';
    } else {
      const u = await first(env, 'SELECT * FROM users WHERE username = ?', String(f.get('username') || '').trim());
      if (u && (await verifyPassword(String(f.get('password') || ''), u.password_hash))) {
        const sess = await createSession(env, u.id);
        await run(env, "UPDATE users SET last_login = datetime('now') WHERE id = ?", u.id);
        await run(env, 'DELETE FROM login_attempts WHERE ip = ?', ip);
        return redirect('/admin', 303, { 'set-cookie': cookie('sess', sess.token, { maxAge: sess.maxAge }) });
      }
      await run(env, 'INSERT INTO login_attempts (ip) VALUES (?)', ip);
      error = 'Wrong username or password.';
    }
  }
  return authShell(ctx, 'Admin login', html`
<form class="auth-card form" method="post">
    <div class="auth-logo"><span class="star">✦</span> ${get(ctx.s, 'brand', 'Portfolio')}</div>
    <h1>Welcome back</h1>
    ${url.searchParams.has('setup') ? html`<div class="alert alert-ok">Admin created. Log in to start editing.</div>` : ''}
    ${url.searchParams.has('expired') ? html`<div class="alert alert-warn">Your session expired. Please log in again.</div>` : ''}
    ${error ? html`<div class="alert alert-err">${error}</div>` : ''}
    <label>Username<input name="username" required autofocus autocomplete="username"></label>
    <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
    <button class="btn btn-primary btn-block">Log in</button>
    <a class="muted small center" href="/">← Back to site</a>
</form>`);
}

export async function logout(ctx) {
  await destroySession(ctx.env, ctx.req);
  return redirect('/admin/login', 303, { 'set-cookie': cookie('sess', '', { maxAge: 0 }) });
}

/* ---------------- Dashboard ---------------- */
const TABLES = ['projects', 'experiences', 'skills', 'services', 'testimonials'];

export async function dashboard(ctx) {
  const { env, req, s } = ctx;
  if (req.method === 'POST') {
    const f = await ctx.form();
    if (f.get('action') === 'clear_samples') {
      for (const t of TABLES) if (f.get('t_' + t)) await run(env, `DELETE FROM ${t} WHERE is_sample = 1`);
      ctx.setFlash('Sample content removed.');
    }
    return redirect('/admin');
  }
  const counts = {};
  const samples = {};
  for (const t of TABLES) {
    const r = await first(env, `SELECT COUNT(*) AS n, COALESCE(SUM(is_sample),0) AS smp FROM ${t}`);
    counts[t] = r.n;
    samples[t] = r.smp;
  }
  const msgs = await all(env, 'SELECT * FROM messages ORDER BY created_at DESC LIMIT 5');
  const unread = (await first(env, 'SELECT COUNT(*) AS n FROM messages WHERE is_read = 0'))?.n || 0;
  const checks = [
    ['Real name set', get(s, 'full_name') && get(s, 'full_name') !== 'Your Name'],
    ['Profile photo uploaded', !!get(s, 'photo')],
    ['Résumé PDF uploaded', !!get(s, 'resume')],
    ['Contact email set', get(s, 'email') && get(s, 'email') !== 'hello@example.com'],
    ['LinkedIn link added', !!get(s, 'social_linkedin')],
    ['Real projects added', counts.projects - samples.projects >= 3],
    ['Real experience added', counts.experiences - samples.experiences >= 1],
    ['At least one testimonial', counts.testimonials > 0],
  ];
  const score = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);
  const anySamples = Object.values(samples).some((n) => n > 0);

  return adminPage(ctx, 'Dashboard', 'dashboard', html`
<section class="grid stats">
    ${['projects', 'experiences', 'skills', 'testimonials'].map((t) => html`<a class="card stat" href="/admin/manage/${t}"><span class="stat-ico">${entities[t].icon}</span><b>${counts[t]}</b><span>${entities[t].label}</span></a>`)}
    <a class="card stat" href="/admin/messages"><span class="stat-ico">✉</span><b>${unread}</b><span>Unread messages</span></a>
</section>
<div class="grid two">
    <section class="card">
        <div class="card-head"><h2>Hire-readiness</h2><span class="pill">${score}%</span></div>
        <div class="meter"><i style="width:${score}%"></i></div>
        <ul class="checklist">${checks.map(([l, ok]) => html`<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${l}</li>`)}</ul>
        <div class="row-gap">
            <a class="btn btn-primary" href="/admin/manage/projects/new">+ Add project</a>
            <a class="btn" href="/admin/manage/experiences/new">+ Add milestone</a>
            <a class="btn" href="/admin/profile">Edit profile</a>
        </div>
    </section>
    <section class="card">
        <div class="card-head"><h2>Latest messages</h2><a href="/admin/messages">View all →</a></div>
        ${msgs.length ? html`<ul class="msg-mini">${msgs.map((m) => html`<li class="${m.is_read ? '' : 'unread'}"><a href="/admin/messages/${m.id}"><b>${m.name}</b> <span class="muted">${m.company || m.email}</span><small>${fmtDate(m.created_at)}</small></a></li>`)}</ul>`
          : html`<p class="muted">No messages yet. When recruiters use your contact form, their messages appear here.</p>`}
    </section>
</div>
${anySamples ? html`
<section class="card warn-card">
    <h2>Sample content is still live</h2>
    <p>Your site contains example items so it looks complete. Edit them with your real work, or remove them once yours are in.</p>
    <form method="post" class="row-gap" data-confirm="Delete the selected sample items? This cannot be undone.">
        ${csrfField(ctx)}<input type="hidden" name="action" value="clear_samples">
        ${TABLES.filter((t) => samples[t]).map((t) => html`<label class="check"><input type="checkbox" name="t_${t}" value="1"> ${entities[t].label} (${samples[t]})</label>`)}
        <button class="btn btn-danger">Remove selected samples</button>
    </form>
</section>` : ''}`);
}

/* ---------------- Profile & site settings ---------------- */
const GROUPS = {
  Identity: {
    full_name: ['Full name', 'text'],
    brand: ['Brand / logo text', 'text', 'Shown in the nav and as the giant watermark.'],
    role_line: ['Role line', 'text', 'e.g. AI Automation Engineer · Full-Stack Developer'],
    location: ['Location', 'text'],
    timezone: ['Time zone', 'tz', 'Used for the live "Local time" pill.'],
    availability: ['Availability badge', 'text', 'e.g. Available for hire. Leave empty to hide.'],
  },
  Hero: {
    eyebrow: ['Eyebrow', 'text'],
    headline: ['Headline', 'text', 'Keep it bold and short (6-9 words).'],
    intro: ['Intro paragraph', 'textarea'],
    rating_text: ['Proof line (next to stars)', 'text', 'e.g. 40+ projects shipped'],
    hero_cards: ['Hero rotating card', 'textarea', 'One per line: <code>LABEL | Sentence</code>'],
    trusted_by: ['Tools strip', 'textarea', 'Comma separated tools / platforms / clients'],
  },
  'Proof numbers': {
    stat_1_value: ['Stat 1 value', 'text'], stat_1_label: ['Stat 1 label', 'text'],
    stat_2_value: ['Stat 2 value', 'text'], stat_2_label: ['Stat 2 label', 'text'],
    stat_3_value: ['Stat 3 value', 'text'], stat_3_label: ['Stat 3 label', 'text'],
    stat_4_value: ['Stat 4 value', 'text'], stat_4_label: ['Stat 4 label', 'text'],
  },
  About: {
    about: ['About me', 'rich', 'Supports **bold**, *italic*, links and "- " lists.'],
    cta_title: ['Contact headline', 'text'],
  },
  'Contact & social': {
    email: ['Public email', 'text'], phone: ['Phone (optional)', 'text'],
    social_linkedin: ['LinkedIn URL', 'text'], social_whatsapp: ['WhatsApp link (https://wa.me/234…)', 'text'], social_github: ['GitHub URL', 'text'],
    social_x: ['X / Twitter URL', 'text'], social_upwork: ['Upwork URL', 'text'],
    social_youtube: ['YouTube URL', 'text'], social_dribbble: ['Dribbble URL', 'text'],
  },
  'SEO & look': {
    seo_title: ['SEO title', 'text', 'Defaults to "Name · Role line".'],
    seo_description: ['Meta description', 'textarea', '150-160 characters works best.'],
    accent: ['Accent colour', 'color'],
  },
};

const TIMEZONES = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['UTC', 'America/New_York', 'Europe/London', 'Africa/Lagos'];

export async function profile(ctx) {
  const { env, req } = ctx;
  if (req.method === 'POST') {
    const f = await ctx.form();
    try {
      for (const fields of Object.values(GROUPS)) {
        for (const [k, def] of Object.entries(fields)) {
          if (!f.has(k)) continue;
          let v = String(f.get(k) || '').trim();
          if (k.startsWith('social_') && v) v = normalizeUrl(v);
          if (def[1] === 'tz' && !TIMEZONES.includes(v)) v = 'UTC';
          if (def[1] === 'color' && !/^#[0-9a-f]{6}$/i.test(v)) v = '#1e3a8a';
          await saveSetting(env, k, v);
        }
      }
      const s = ctx.s;
      const photo = await storeUpload(env, f.get('photo'), 'image');
      if (photo) { await deleteUpload(env, get(s, 'photo')); await saveSetting(env, 'photo', photo); }
      else if (f.get('photo_remove')) { await deleteUpload(env, get(s, 'photo')); await saveSetting(env, 'photo', ''); }
      const aboutPhoto = await storeUpload(env, f.get('about_photo'), 'image');
      if (aboutPhoto) { await deleteUpload(env, get(s, 'about_photo')); await saveSetting(env, 'about_photo', aboutPhoto); }
      else if (f.get('about_photo_remove')) { await deleteUpload(env, get(s, 'about_photo')); await saveSetting(env, 'about_photo', ''); }
      const resume = await storeUpload(env, f.get('resume'), 'doc');
      if (resume) { await deleteUpload(env, get(s, 'resume')); await saveSetting(env, 'resume', resume); }
      else if (f.get('resume_remove')) { await deleteUpload(env, get(s, 'resume')); await saveSetting(env, 'resume', ''); }
      ctx.setFlash('Profile saved.');
    } catch (e) {
      ctx.setFlash(e.message, 'err');
    }
    return redirect('/admin/profile');
  }

  const s = ctx.s;
  return adminPage(ctx, 'Profile & Site', 'profile', html`
<form method="post" enctype="multipart/form-data" class="form">
    ${csrfField(ctx)}
    <section class="card">
        <div class="card-head"><h2>Photo &amp; résumé</h2></div>
        <div class="grid two">
            <div class="img-field">
                <div class="img-prev portrait" data-prev="photo">${s.photo ? html`<img src="${mediaUrl(s.photo)}" alt="">` : html`<span>No photo</span>`}</div>
                <div>
                    <label>Portrait photo</label>
                    <input type="file" name="photo" accept="image/*" data-preview="photo">
                    <small class="help">Best: a tall cut-out (transparent PNG/WebP), about 1200×1500px, under 8 MB. It's placed in the centre of the hero.</small>
                    ${s.photo ? html`<label class="check small"><input type="checkbox" name="photo_remove" value="1"> Remove photo</label>` : ''}
                </div>
            </div>
            <div class="img-field">
                <div class="img-prev portrait" data-prev="about_photo">${s.about_photo ? html`<img src="${mediaUrl(s.about_photo)}" alt="">` : html`<span>Uses portrait</span>`}</div>
                <div>
                    <label>About section photo</label>
                    <input type="file" name="about_photo" accept="image/*" data-preview="about_photo">
                    <small class="help">Optional. Shown beside "About"; a normal photo works well (portrait, about 1000×1250px). Leave empty to reuse the portrait.</small>
                    ${s.about_photo ? html`<label class="check small"><input type="checkbox" name="about_photo_remove" value="1"> Remove about photo</label>` : ''}
                </div>
            </div>
            <div>
                <label>Résumé / CV (PDF)</label>
                <input type="file" name="resume" accept="application/pdf">
                ${s.resume ? html`<p class="small"><a target="_blank" href="${mediaUrl(s.resume)}">Current résumé ↗</a></p><label class="check small"><input type="checkbox" name="resume_remove" value="1"> Remove résumé</label>` : ''}
                <small class="help">Adds a "Download CV" button across the site.</small>
            </div>
        </div>
    </section>
    ${Object.entries(GROUPS).map(([g, fields]) => html`
    <section class="card">
        <div class="card-head"><h2>${g}</h2></div>
        <div class="form-grid">
        ${Object.entries(fields).map(([k, [label, type, help]]) => {
          const v = String(s[k] ?? '');
          const wide = type === 'textarea' || type === 'rich' || k === 'headline';
          let input;
          if (type === 'textarea') input = html`<textarea id="s_${k}" name="${k}" rows="3">${v}</textarea>`;
          else if (type === 'rich') input = html`<textarea id="s_${k}" name="${k}" rows="8">${v}</textarea>`;
          else if (type === 'tz') input = html`<select id="s_${k}" name="${k}">${TIMEZONES.map((tz) => html`<option ${tz === v ? raw('selected') : ''}>${tz}</option>`)}</select>`;
          else if (type === 'color') input = html`<input type="color" id="s_${k}" name="${k}" value="${v || '#1e3a8a'}">`;
          else input = html`<input id="s_${k}" name="${k}" value="${v}">`;
          return html`<div class="field ${wide ? 'wide' : ''}"><label for="s_${k}">${label}</label>${input}${help ? html`<small class="help">${raw(help)}</small>` : ''}</div>`;
        })}
        </div>
    </section>`)}
    <div class="form-actions sticky">
        <a class="btn" href="/" target="_blank">View site ↗</a>
        <span class="spacer"></span>
        <button class="btn btn-primary">Save profile</button>
    </div>
</form>`);
}

/* ---------------- Messages ---------------- */
export async function messages(ctx, id) {
  const { env, req } = ctx;
  if (req.method === 'POST') {
    const op = String((await ctx.form()).get('op') || '');
    if (op === 'delete' && id) { await run(env, 'DELETE FROM messages WHERE id = ?', id); ctx.setFlash('Message deleted.'); }
    else if (op === 'unread' && id) await run(env, 'UPDATE messages SET is_read = 0 WHERE id = ?', id);
    else if (op === 'read_all') await run(env, 'UPDATE messages SET is_read = 1');
    return redirect('/admin/messages');
  }
  if (id) {
    const m = await first(env, 'SELECT * FROM messages WHERE id = ?', id);
    if (!m) return redirect('/admin/messages');
    await run(env, 'UPDATE messages SET is_read = 1 WHERE id = ?', id);
    return adminPage(ctx, 'Message', 'messages', html`
<article class="card message">
    <div class="card-head">
        <div><h2>${m.name}</h2><p class="muted">${m.email}${m.company ? ' · ' + m.company : ''}${m.topic ? ' · ' + m.topic : ''}</p></div>
        <small class="muted">${fmtDate(m.created_at, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>
    </div>
    <div class="message-body">${String(m.message).split('\n').map((l, i) => html`${i ? raw('<br>') : ''}${l}`)}</div>
    <div class="form-actions">
        <a class="btn" href="/admin/messages">← All messages</a>
        <span class="spacer"></span>
        <form method="post">${csrfField(ctx)}<input type="hidden" name="op" value="unread"><button class="btn">Mark unread</button></form>
        <form method="post" data-confirm="Delete this message?">${csrfField(ctx)}<input type="hidden" name="op" value="delete"><button class="btn btn-danger">Delete</button></form>
        <a class="btn btn-primary" href="mailto:${m.email}?subject=${encodeURIComponent('Re: your message')}">Reply by email</a>
    </div>
</article>`);
  }
  const rows = await all(env, 'SELECT * FROM messages ORDER BY created_at DESC');
  return adminPage(ctx, 'Messages', 'messages', html`
<div class="toolbar">
    <input type="search" placeholder="Filter…" class="filter" data-filter="#list">
    <span class="spacer"></span>
    <form method="post">${csrfField(ctx)}<input type="hidden" name="op" value="read_all"><button class="btn">Mark all read</button></form>
</div>
${rows.length ? html`
<div class="card table-wrap">
<table class="table" id="list">
    <thead><tr><th>From</th><th>Company</th><th>Topic</th><th>Message</th><th>Received</th></tr></thead>
    <tbody>
    ${rows.map((m) => html`<tr class="${m.is_read ? '' : 'unread'}" data-href="/admin/messages/${m.id}">
        <td><b>${m.name}</b><br><small class="muted">${m.email}</small></td>
        <td>${m.company}</td>
        <td>${m.topic ? html`<span class="pill">${m.topic}</span>` : ''}</td>
        <td>${truncate(m.message, 80)}</td>
        <td><small>${fmtDate(m.created_at)}</small></td>
    </tr>`)}
    </tbody>
</table>
</div>` : html`<div class="card empty"><p>No messages yet. Share your portfolio link and they'll appear here.</p></div>`}`);
}

/* ---------------- Account ---------------- */
export async function account(ctx) {
  const { env, req } = ctx;
  if (req.method === 'POST') {
    const f = await ctx.form();
    const u = await first(env, 'SELECT * FROM users WHERE id = ?', ctx.user.user_id);
    const cur = String(f.get('current') || '');
    const nw = String(f.get('new') || '');
    const username = String(f.get('username') || '').trim();
    if (!u || !(await verifyPassword(cur, u.password_hash))) ctx.setFlash('Current password is incorrect.', 'err');
    else if (!USER_RE.test(username)) ctx.setFlash('Username must be 3-40 characters: letters, numbers, dot, dash or underscore.', 'err');
    else if (nw && nw.length < 10) ctx.setFlash('New password must be at least 10 characters.', 'err');
    else if (nw && nw !== String(f.get('confirm') || '')) ctx.setFlash('New passwords do not match.', 'err');
    else {
      await run(env, 'UPDATE users SET username = ? WHERE id = ?', username, u.id);
      if (nw) {
        await run(env, 'UPDATE users SET password_hash = ? WHERE id = ?', await hashPassword(nw), u.id);
        // sign out every other session
        await run(env, 'DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', u.id, ctx.user.token_hash);
      }
      ctx.setFlash('Account updated.');
    }
    return redirect('/admin/account');
  }
  return adminPage(ctx, 'Account', 'account', html`
<form method="post" class="card form narrow">
    ${csrfField(ctx)}
    <label>Username<input name="username" value="${ctx.user.username}" required></label>
    <label>New password <small class="muted">(leave empty to keep)</small><input type="password" name="new" autocomplete="new-password" minlength="10"></label>
    <label>Confirm new password<input type="password" name="confirm" autocomplete="new-password"></label>
    <hr>
    <label>Current password <em>*</em><input type="password" name="current" required autocomplete="current-password"></label>
    <button class="btn btn-primary">Update account</button>
</form>`);
}
