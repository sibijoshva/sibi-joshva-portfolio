// All saving, login and uploads happen here, on the server. The password is only read from the environment.
import { getStore } from '@netlify/blobs';
import { createHmac, timingSafeEqual, createHash, randomUUID } from 'node:crypto';

const CHUNK = 3 * 1024 * 1024;               // stays under Netlify's request size limit
const MAX = { image: 3 * 1024 * 1024, video: 100 * 1024 * 1024 };
const TYPES = /^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime))$/;
const HOURS = 12;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const sign = (v, key) => createHmac('sha256', 'portfolio:' + key).update(v).digest('hex');
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const authed = (req, key) => {
  const [exp, mac] = (req.headers.get('authorization') || '').replace('Bearer ', '').split('.');
  return Boolean(mac) && Number(exp) > Date.now() && same(mac, sign(exp, key));
};

export function createHandler(openStore, env) {
  return async (req, context = {}) => {
    const url = new URL(req.url), path = url.pathname, method = req.method;
    const store = openStore();
    const password = env('ADMIN_PASSWORD') || '';

    if (path.startsWith('/media/') && (method === 'GET' || method === 'HEAD')) return media(store, req, path.slice(7));
    if (path === '/api/content' && method === 'GET') {
      const saved = await store.get('content', { type: 'json' });
      return saved ? json(saved) : json({ saved: false }, 404);
    }
    if (password.length < 8) return json({ error: 'Set ADMIN_PASSWORD (8 or more characters) in Netlify, then redeploy.' }, 503);

    if (path === '/api/login' && method === 'POST') {
      const who = 'attempts/' + createHash('sha256').update(context.ip || 'unknown').digest('hex').slice(0, 24);
      const a = (await store.get(who, { type: 'json' })) || { n: 0, until: 0 };
      if (a.until > Date.now()) return json({ error: 'Too many tries. Wait 15 minutes.' }, 429);
      const body = await req.json().catch(() => ({}));
      if (!same(String(body.password || ''), password)) {
        const n = a.n + 1;
        await store.setJSON(who, n >= 5 ? { n: 0, until: Date.now() + 15 * 60e3 } : { n, until: 0 });
        await new Promise(r => setTimeout(r, 600));
        return json({ error: 'Wrong password.' }, 401);
      }
      await store.delete(who);
      const exp = String(Date.now() + HOURS * 36e5);
      return json({ token: `${exp}.${sign(exp, password)}` });
    }

    if (!authed(req, password)) return json({ error: 'Please log in again.' }, 401);

    if (path === '/api/session' && method === 'GET') return json({ ok: true });
    if (path === '/api/content' && method === 'PUT') {
      const text = await req.text();
      if (text.length > 600_000) return json({ error: 'Content is too large.' }, 413);
      let c; try { c = JSON.parse(text); } catch { return json({ error: 'Invalid content.' }, 400); }
      if (!c?.hero || !c?.edits?.videos || !Array.isArray(c.projects) || !c.contact || !c.resume || !c.shop) return json({ error: 'Content is incomplete.' }, 400);
      const before = await store.get('content', { type: 'json' });
      if (before) await store.setJSON('previous', before);
      await store.setJSON('content', c);
      await cleanup(store, [text, JSON.stringify(before || {})].join(''));
      return json({ ok: true });
    }
    if (path === '/api/previous' && method === 'GET') {
      const p = await store.get('previous', { type: 'json' });
      return p ? json(p) : json({ error: 'There is no earlier save yet.' }, 404);
    }
    if (path === '/api/upload' && method === 'POST') {
      const id = url.searchParams.get('id') || '', type = url.searchParams.get('type') || '';
      const index = Number(url.searchParams.get('index')), total = Number(url.searchParams.get('total')), size = Number(url.searchParams.get('size'));
      if (!TYPES.test(type)) return json({ error: 'Use a JPG, PNG or WebP image, or an MP4, WebM or MOV video.' }, 415);
      const kind = type.split('/')[0];
      if (!(size > 0 && size <= MAX[kind])) return json({ error: `That ${kind} is too big (limit ${MAX[kind] / 1048576} MB).` }, 413);
      if (!(total === Math.ceil(size / CHUNK) && Number.isInteger(index) && index >= 0 && index < total)) return json({ error: 'Bad upload.' }, 400);
      if (index > 0 && !/^[0-9a-f-]{36}$/.test(id)) return json({ error: 'Bad upload.' }, 400);
      const fileId = index === 0 ? randomUUID() : id;
      const data = await req.arrayBuffer();
      const expected = index === total - 1 ? size - CHUNK * (total - 1) : CHUNK;
      if (data.byteLength !== expected) return json({ error: 'Upload was cut off. Try again.' }, 400);
      await store.set(`file/${fileId}/${index}`, data);
      if (index === total - 1) await store.setJSON(`meta/${fileId}`, { type, size, total, at: Date.now() });
      return json({ id: fileId, url: `/media/${fileId}` });
    }
    return json({ error: 'Not found.' }, 404);
  };
}

async function media(store, req, id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: 'Not found.' }, 404);
  const meta = await store.get(`meta/${id}`, { type: 'json' });
  if (!meta) return json({ error: 'Not found.' }, 404);
  const headers = { 'content-type': meta.type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' };
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (range) {
    let start = range[1] ? Number(range[1]) : Math.max(0, meta.size - Number(range[2]));
    let end = range[1] && range[2] ? Number(range[2]) : meta.size - 1;
    if (start >= meta.size || end < start) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${meta.size}` } });
    const i = Math.floor(start / CHUNK);
    end = Math.min(end, (i + 1) * CHUNK - 1, meta.size - 1);   // one piece per request
    const piece = await store.get(`file/${id}/${i}`, { type: 'arrayBuffer' });
    return new Response(piece.slice(start - i * CHUNK, end - i * CHUNK + 1), { status: 206, headers: { ...headers, 'content-range': `bytes ${start}-${end}/${meta.size}`, 'content-length': String(end - start + 1) } });
  }
  let i = 0;
  const body = req.method === 'HEAD' ? null : new ReadableStream({
    async pull(c) {
      if (i >= meta.total) return c.close();
      c.enqueue(new Uint8Array(await store.get(`file/${id}/${i++}`, { type: 'arrayBuffer' })));
    },
  });
  return new Response(body, { headers: { ...headers, 'content-length': String(meta.size) } });
}

// Remove uploads that neither the live site nor the last save uses, after a day's grace.
async function cleanup(store, used) {
  const { blobs } = await store.list({ prefix: 'meta/' });
  for (const { key } of blobs) {
    const id = key.slice(5);
    if (used.includes(id)) continue;
    const m = await store.get(key, { type: 'json' });
    if (!m || Date.now() - m.at < 864e5) continue;
    for (let i = 0; i < m.total; i++) await store.delete(`file/${id}/${i}`);
    await store.delete(key);
  }
}

export default createHandler(() => getStore({ name: 'portfolio', consistency: 'strong' }), k => process.env[k]);
export const config = { path: ['/api/*', '/media/*'] };
