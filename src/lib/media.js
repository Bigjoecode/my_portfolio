// Uploaded files live in Workers KV (binding MEDIA). Keys are random, so responses are cacheable forever.
const MAX = 8 * 1024 * 1024;

function sniff(bytes) {
  const b = bytes;
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b[0] === 0x89 && s(1, 3) === 'PNG') return ['image/png', 'png'];
  if (s(0, 4) === 'GIF8') return ['image/gif', 'gif'];
  if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return ['image/webp', 'webp'];
  if (s(4, 4) === 'ftyp' && /avi[fs]/.test(s(8, 4))) return ['image/avif', 'avif'];
  if (s(0, 5) === '%PDF-') return ['application/pdf', 'pdf'];
  return [null, null];
}

/**
 * Store an uploaded File. Returns the key, or null when no file was sent.
 * kind: 'image' | 'doc'. Throws Error with a user-facing message on invalid input.
 */
export async function storeUpload(env, file, kind = 'image') {
  if (!file || typeof file === 'string' || !file.size) return null;
  if (file.size > MAX) throw new Error('File is larger than 8 MB.');
  const buf = await file.arrayBuffer();
  const [mime, ext] = sniff(new Uint8Array(buf.slice(0, 16)));
  const ok = kind === 'image' ? mime && mime.startsWith('image/') : mime === 'application/pdf';
  if (!ok) throw new Error(kind === 'image' ? 'Please upload a JPG, PNG, WebP, GIF or AVIF image.' : 'Please upload a PDF file.');
  const d = new Date();
  const stamp = d.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const key = `${stamp}-${rand}.${ext}`;
  await env.MEDIA.put(key, buf, { metadata: { type: mime, name: String(file.name || '').slice(0, 120) } });
  return key;
}

export async function deleteUpload(env, key) {
  if (key && !/^https?:\/\//i.test(key)) {
    await env.MEDIA.delete(key);
    await caches.default.delete(mediaCacheKey(env, key)).catch(() => {});
  }
}

export async function serveMedia(env, key, ctx) {
  if (!/^[\w.-]{1,80}$/.test(key)) return new Response('Not found', { status: 404 });
  const cache = caches.default;
  const cacheKey = mediaCacheKey(env, key);
  let res = await cache.match(cacheKey);
  if (res) return res;
  const { value, metadata } = await env.MEDIA.getWithMetadata(key, { type: 'arrayBuffer' });
  if (!value) return new Response('Not found', { status: 404 });
  res = new Response(value, {
    headers: {
      'content-type': metadata?.type || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      ...(metadata?.type === 'application/pdf' ? { 'content-disposition': 'inline; filename="resume.pdf"' } : {}),
    },
  });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

// Bump MEDIA_CACHE_VERSION in wrangler.toml to drop every cached media file at once
// (e.g. after deleting an image directly from KV).
function mediaCacheKey(env, key) {
  return new Request(`https://media.cache/v${env.MEDIA_CACHE_VERSION || '1'}/${key}`);
}
