// Run the whole site on your computer: ADMIN_PASSWORD=your-password npm run dev
// Saves go to the .local-data folder instead of Netlify.
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHandler } from './netlify/functions/api.mjs';

const DATA = '.local-data';
const file = k => path.join(DATA, encodeURIComponent(k));
const store = {
  async get(k, o = {}) { try { const b = await fs.readFile(file(k)); return o.type === 'json' ? JSON.parse(b) : b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } catch { return null; } },
  async set(k, v) { await fs.mkdir(DATA, { recursive: true }); await fs.writeFile(file(k), Buffer.from(v)); },
  async setJSON(k, v) { await this.set(k, JSON.stringify(v)); },
  async delete(k) { await fs.rm(file(k), { force: true }); },
  async list({ prefix }) { const all = await fs.readdir(DATA).catch(() => []); return { blobs: all.map(decodeURIComponent).filter(k => k.startsWith(prefix)).map(key => ({ key })) }; },
};
const api = createHandler(() => store, k => process.env[k]);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (/^\/(api|media)\//.test(url.pathname)) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await api(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), { ip: req.socket.remoteAddress });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  let p = path.join('public', path.normalize(decodeURIComponent(url.pathname)));
  if (url.pathname.endsWith('/')) p = path.join(p, 'index.html'); else if (url.pathname === '/admin') p = 'public/admin/index.html';
  try { const b = await fs.readFile(p); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end('Not found'); }
}).listen(process.env.PORT || 8888, () => console.log('http://localhost:' + (process.env.PORT || 8888)));
