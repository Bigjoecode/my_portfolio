import { esc, raw } from './html.js';

export function slugify(s) {
  const out = String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return out || 'item';
}

/** "a, b, c" -> ['a','b','c'] */
export function csvList(s) {
  if (!s) return [];
  return String(s).split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
}

/** "Label | Value" lines -> [{label, value}] */
export function pairs(s) {
  return String(s || '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const i = l.indexOf('|');
      return i === -1 ? { label: l.trim(), value: '' } : { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() };
    });
}

function inline(s) {
  let t = esc(s);
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*(?!\*)(.+?)\*/g, '$1<em>$2</em>');
  t = t.replace(/`(.+?)`/g, '<code>$1</code>');
  t = t.replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return t;
}

/** Tiny safe markdown: paragraphs, **bold**, *italic*, `code`, [links](url), "- " lists, "## " headings. */
export function rich(text) {
  const blocks = String(text || '').replace(/\r\n/g, '\n').trim().split(/\n{2,}/).filter(Boolean);
  let out = '';
  for (const b of blocks) {
    const lines = b.split('\n');
    if (lines.length === 1 && /^#{2,3}\s+/.test(lines[0])) {
      out += '<h3>' + inline(lines[0].replace(/^#{2,3}\s+/, '')) + '</h3>';
    } else if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      out += '<ul>' + lines.map((l) => '<li>' + inline(l.replace(/^\s*[-*]\s+/, '')) + '</li>').join('') + '</ul>';
    } else {
      out += '<p>' + lines.map(inline).join('<br>') + '</p>';
    }
  }
  return raw(out);
}

export const projectCategories = {
  'ai-automation': 'AI & Automation',
  'full-stack': 'Full-Stack Web',
  seo: 'SEO & Performance',
  mobile: 'Mobile Apps',
  software: 'Software Engineering',
};

export function socials(s) {
  const map = { github: 'GitHub', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', x: 'X / Twitter', upwork: 'Upwork', youtube: 'YouTube', dribbble: 'Dribbble' };
  return Object.entries(map)
    .filter(([k]) => s['social_' + k])
    .map(([k, label]) => ({ key: k, label, url: s['social_' + k] }));
}

export function mediaUrl(v) {
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return '/media/' + encodeURIComponent(v.replace(/^.*[\\/]/, ''));
}

export function truncate(s, n) {
  s = String(s || '');
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

export function fmtDate(iso, opts = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) {
  const d = new Date(String(iso).replace(' ', 'T') + (String(iso).includes('Z') ? '' : 'Z'));
  return isNaN(d) ? String(iso) : d.toLocaleString('en-US', opts);
}

export function normalizeUrl(v) {
  v = String(v || '').trim();
  if (v && !/^https?:\/\//i.test(v)) v = 'https://' + v;
  return v;
}

export function isValidUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Parse a gallery column ("key|caption" per line) into [{ key, caption }]. */
export function galleryItems(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf('|');
    return i < 0 ? { key: l, caption: '' } : { key: l.slice(0, i).trim(), caption: l.slice(i + 1).trim() };
  }).filter((g) => g.key);
}

export function galleryText(items) {
  return items.map((g) => g.key + (g.caption ? '|' + g.caption.replace(/[\r\n|]+/g, ' ') : '')).join('\n');
}
