// Generic CRUD for every content type in entities.js
import { html, raw, redirect } from '../../lib/html.js';
import { all, first, run } from '../../lib/db.js';
import { storeUpload, deleteUpload } from '../../lib/media.js';
import { slugify, mediaUrl, truncate, normalizeUrl, isValidUrl, galleryItems, galleryText } from '../../lib/util.js';
import { entities } from '../../entities.js';
import { adminPage, csrfField } from './layout.js';

export async function manage(ctx, key, action, id) {
  const ent = entities[key];
  if (!ent) return null;
  const { env, req } = ctx;
  const fields = ent.fields;
  const base = '/admin/manage/' + key;

  /* ---------- POST ---------- */
  if (req.method === 'POST') {
    const f = await ctx.form();

    if (f.get('op') === 'delete' && id) {
      const row = await first(env, `SELECT * FROM ${key} WHERE id = ?`, id);
      if (row) {
        for (const [n, d] of Object.entries(fields)) {
          if (d.type === 'image') await deleteUpload(env, row[n]);
          if (d.type === 'gallery') for (const g of galleryItems(row[n])) await deleteUpload(env, g.key);
        }
        await run(env, `DELETE FROM ${key} WHERE id = ?`, id);
        ctx.setFlash(ent.single + ' deleted.');
      }
      return redirect(base);
    }

    const existing = id ? await first(env, `SELECT * FROM ${key} WHERE id = ?`, id) : null;
    const data = {};
    const errors = [];
    try {
      for (const [name, d] of Object.entries(fields)) {
        const val = f.get(name);
        switch (d.type) {
          case 'checkbox': data[name] = val ? 1 : 0; break;
          case 'number': data[name] = parseInt(val, 10) || 0; break;
          case 'image': {
            const up = await storeUpload(env, val, 'image');
            if (up) { await deleteUpload(env, existing?.[name]); data[name] = up; }
            else if (f.get(name + '_remove')) { await deleteUpload(env, existing?.[name]); data[name] = null; }
            else if (String(f.get(name + '_url') || '').trim()) {
              const u = normalizeUrl(f.get(name + '_url'));
              if (isValidUrl(u)) data[name] = u; else errors.push(d.label + ' URL is not valid.');
            }
            break;
          }
          case 'gallery': {
            const kept = [];
            for (const [i, g] of galleryItems(existing?.[name]).entries()) {
              if (f.get(`${name}_rm_${i}`)) { await deleteUpload(env, g.key); continue; }
              const cap = f.get(`${name}_cap_${i}`);
              kept.push({ key: g.key, caption: typeof cap === 'string' ? cap.trim() : g.caption });
            }
            for (const file of f.getAll(name)) {
              const up = await storeUpload(env, file, 'image');
              if (up) kept.push({ key: up, caption: '' });
            }
            data[name] = galleryText(kept);
            break;
          }
          case 'url': {
            const v = normalizeUrl(val);
            if (v && !isValidUrl(v)) errors.push(d.label + ' is not a valid URL.');
            data[name] = v;
            break;
          }
          case 'select': {
            const v = String(val || '');
            data[name] = Object.hasOwn(d.options, v) ? v : Object.keys(d.options)[0];
            break;
          }
          default: data[name] = String(val ?? '').trim();
        }
        if (d.required && (data[name] ?? '') === '') errors.push(d.label + ' is required.');
      }
    } catch (e) {
      errors.push(e.message);
    }

    if (fields.slug) {
      let slug = slugify(data.slug || data.title);
      const baseSlug = slug;
      let n = 2;
      while (await first(env, `SELECT id FROM ${key} WHERE slug = ? AND id <> ?`, slug, id || 0)) slug = `${baseSlug}-${n++}`;
      data.slug = slug;
    }
    if (fields.level) data.level = Math.max(0, Math.min(100, data.level));

    if (errors.length) {
      ctx.setFlash(errors.join(' '), 'err');
      // Re-render the form with the submitted values instead of losing them
      return renderForm(ctx, key, existing, Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === 'string')));
    }

    data.is_sample = 0; // anything you've touched is yours
    const cols = Object.keys(data);
    if (existing) {
      if (key === 'projects') data.updated_at = new Date().toISOString();
      const c2 = Object.keys(data);
      await run(env, `UPDATE ${key} SET ${c2.map((c) => `"${c}" = ?`).join(', ')} WHERE id = ?`, ...Object.values(data), id);
      ctx.setFlash(ent.single + ' saved.');
    } else {
      const r = await run(env, `INSERT INTO ${key} (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...Object.values(data));
      id = r.meta.last_row_id;
      ctx.setFlash(ent.single + ' created.');
    }
    return redirect(f.get('save_new') ? base + '/new' : `${base}/${id}`);
  }

  /* ---------- GET ---------- */
  if (action === 'new') return renderForm(ctx, key, null, null);
  if (action === 'edit') {
    const row = await first(env, `SELECT * FROM ${key} WHERE id = ?`, id);
    if (!row) return redirect(base);
    return renderForm(ctx, key, row, null);
  }

  const rows = await all(env, `SELECT * FROM ${key} ORDER BY ${ent.order}`);
  const titleCol = ent.list.find((c) => c === 'title' || c === 'name');
  return adminPage(ctx, ent.label, key, html`
<div class="toolbar">
    <input type="search" placeholder="Filter…" class="filter" data-filter="#list">
    <span class="spacer"></span>
    <a class="btn btn-primary" href="${base}/new">+ New ${ent.single.toLowerCase()}</a>
</div>
${rows.length ? html`
<div class="card table-wrap">
<table class="table" id="list">
    <thead><tr>${ent.list.map((c) => html`<th>${fields[c]?.label || c}</th>`)}<th></th></tr></thead>
    <tbody>
    ${rows.map((r) => html`<tr data-href="${base}/${r.id}">
        ${ent.list.map((c) => {
          const d = fields[c] || { type: 'text' };
          const v = r[c] ?? '';
          let cell;
          if (d.type === 'image') cell = v ? html`<img class="thumb" src="${mediaUrl(v)}" alt="">` : html`<span class="thumb ph"></span>`;
          else if (d.type === 'checkbox') cell = v ? html`<span class="pill pill-ok">Yes</span>` : html`<span class="pill">No</span>`;
          else if (d.type === 'select') cell = html`<span class="pill">${d.options[v] || v}</span>`;
          else if (c === 'level') cell = html`<div class="meter sm"><i style="width:${Number(v) || 0}%"></i></div>`;
          else cell = html`${truncate(v, 70)}${c === titleCol && r.is_sample ? html`<span class="pill pill-warn">sample</span>` : ''}`;
          return html`<td class="col-${c}">${cell}</td>`;
        })}
        <td class="right"><a class="btn btn-sm" href="${base}/${r.id}">Edit</a></td>
    </tr>`)}
    </tbody>
</table>
</div>` : html`<div class="card empty"><p>Nothing here yet.</p><a class="btn btn-primary" href="${base}/new">Add the first one</a></div>`}`);
}

function renderForm(ctx, key, row, old) {
  const ent = entities[key];
  const base = '/admin/manage/' + key;
  const action = row ? `${base}/${row.id}` : base + '/new';
  return adminPage(ctx, (row ? 'Edit ' : 'New ') + ent.single.toLowerCase(), key, html`
<form method="post" enctype="multipart/form-data" class="card form editor" action="${action}">
    ${csrfField(ctx)}
    <div class="form-grid">
    ${Object.entries(ent.fields).map(([name, d]) => {
      const val = old ? (old[name] ?? '') : row ? (row[name] ?? '') : (d.default ?? '');
      const wide = ['textarea', 'rich', 'image', 'gallery'].includes(d.type) || name === 'title' || name === 'summary';
      let input;
      if (d.type === 'checkbox') {
        const checked = old ? !!old[name] : !!val;
        return html`<div class="field type-checkbox"><label class="check"><input type="checkbox" name="${name}" value="1" ${checked ? raw('checked') : ''}> ${d.label}</label>${d.help ? html`<small class="help">${raw(d.help)}</small>` : ''}</div>`;
      }
      if (d.type === 'select') input = html`<select id="f_${name}" name="${name}">${Object.entries(d.options).map(([ov, ol]) => html`<option value="${ov}" ${String(val) === ov ? raw('selected') : ''}>${ol}</option>`)}</select>`;
      else if (d.type === 'textarea') input = html`<textarea id="f_${name}" name="${name}" rows="3">${val}</textarea>`;
      else if (d.type === 'rich') input = html`<textarea id="f_${name}" name="${name}" rows="7" class="rich">${val}</textarea>`;
      else if (d.type === 'image') {
        const cur = row?.[name];
        input = html`<div class="img-field">
            <div class="img-prev" data-prev="${name}">${cur ? html`<img src="${mediaUrl(cur)}" alt="">` : html`<span>No image</span>`}</div>
            <div>
                <input type="file" id="f_${name}" name="${name}" accept="image/*" data-preview="${name}">
                <input type="url" name="${name}_url" placeholder="…or paste an image URL">
                ${cur ? html`<label class="check small"><input type="checkbox" name="${name}_remove" value="1"> Remove current image</label>` : ''}
            </div>
        </div>`;
      } else if (d.type === 'gallery') {
        const items = galleryItems(row?.[name]);
        input = html`<div class="gal-field">
            ${items.length ? html`<div class="gal-list">${items.map((g, i) => html`<div class="gal-item">
                <img src="${mediaUrl(g.key)}" alt="">
                <input type="text" name="${name}_cap_${i}" value="${g.caption}" placeholder="Caption (optional)">
                <label class="check small"><input type="checkbox" name="${name}_rm_${i}" value="1"> Remove</label>
            </div>`)}</div>` : html`<p class="muted small">No screenshots yet.</p>`}
            <input type="file" id="f_${name}" name="${name}" accept="image/*" multiple>
        </div>`;
      } else input = html`<input id="f_${name}" name="${name}" type="${d.type === 'number' ? 'number' : 'text'}" value="${val}" ${d.type === 'url' ? raw('inputmode="url" placeholder="https://"') : ''}>`;
      return html`<div class="field ${wide ? 'wide' : ''} type-${d.type}">
            <label for="f_${name}">${d.label}${d.required ? raw(' <em>*</em>') : ''}</label>
            ${input}
            ${d.help ? html`<small class="help">${raw(d.help)}</small>` : ''}
            ${d.type === 'rich' ? html`<small class="help">Supports **bold**, *italic*, [links](https://…) and "- " bullet lists.</small>` : ''}
        </div>`;
    })}
    </div>
    <div class="form-actions">
        <a class="btn" href="${base}">← Back</a>
        <span class="spacer"></span>
        ${key === 'projects' && row ? html`<a class="btn" target="_blank" href="/project/${encodeURIComponent(row.slug)}">Preview ↗</a>` : ''}
        <button class="btn" name="save_new" value="1">Save &amp; add another</button>
        <button class="btn btn-primary">Save</button>
    </div>
</form>
${row ? html`<form method="post" action="${base}/${row.id}" data-confirm="Delete this item permanently?" class="danger-zone">${csrfField(ctx)}<input type="hidden" name="op" value="delete"><button class="btn btn-danger">Delete ${ent.single.toLowerCase()}</button></form>` : ''}`);
}
