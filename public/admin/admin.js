const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
const clone = v => JSON.parse(JSON.stringify(v));
const CHUNK = 3 * 1024 * 1024;
let token = '', draft, saved, defaults, busy = 0;
try { token = sessionStorage.getItem('t') || ''; } catch {}

async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, cache: 'no-store', headers: { ...(opts.headers || {}), ...(token ? { authorization: 'Bearer ' + token } : {}) } });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/api/login') showLogin(data.error);
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong (' + r.status + '). Try again.'), { status: r.status });
  return data;
}
const say = (msg, bad) => { $('status').textContent = msg; $('status').className = bad ? 'bad' : ''; };
const dirty = () => JSON.stringify(draft) !== JSON.stringify(saved);
const changed = () => say(dirty() ? 'Unsaved changes' : '');

/* What can be edited. [key, label, type, extra] */
const T = 'text', A = 'area', U = 'url', I = 'image';
const linkFields = [['label', 'Button or link name', T], ['url', 'Link (https://… or #section)', U]];
const SECTIONS = [
  ['Site, menu and background', null, [['siteTitle', 'Browser tab title', T], ['brand', 'Name at top left', T], ['background', 'Background image', I], ['nav', 'Menu links', 'list', linkFields], ['sound.off', 'Music button: off', T], ['sound.on', 'Music button: on', T]]],
  ['Profile (top of page)', 'hero', [['photo', 'Profile photo', I, { square: true }], ['title', 'Name', T], ['text', 'Bio', A], ['hint', 'Small hint line', T], ['buttons', 'Buttons', 'list', linkFields]]],
  ['Video gallery', 'edits', [['title', 'Heading', T], ['videos', 'Videos', 'list', [['title', 'Title', T], ['src', 'Video', 'video'], ['poster', 'Thumbnail', I]]], ['badge.label', 'Button on video: name', T], ['badge.url', 'Button on video: link', U], ['follow.label', 'Big follow button: name', T], ['follow.url', 'Big follow button: link', U], ['previous', 'Previous button', T], ['next', 'Next button', T], ['fullScreen', 'Full screen button', T], ['tapSound', 'Sound button: muted', T], ['soundOn', 'Sound button: on', T]]],
  ['About me', 'about', [['title', 'Heading', T], ['text', 'Description', A], ['photo', 'Photo', I], ['facts', 'Highlights', 'list', [['big', 'Big text', T], ['small', 'Small text', T]]]]],
  ['My work (projects)', null, [['projects', 'Projects', 'list', [['title', 'Title', T], ['kind', 'Type or date', T], ['text', 'Description', A], ['image', 'Project image', I], ['url', 'Link (optional)', U], ['linkLabel', 'Link name', T]]]]],
  ['Shop and services', 'shop', [['title', 'Heading', T], ['text', 'Description', A], ['ticker', 'Moving text strip', 'strings'], ['offers', 'Boxes', 'list', [['title', 'Title', T], ['text', 'Description', A], ['image', 'Image', I], ['label', 'Button name', T], ['url', 'Link', U]]]]],
  ['Skills', 'skills', [['title', 'Heading', T], ['items', 'Skills', 'strings']]],
  ['Resume', 'resume', [['title', 'Heading', T], ['groups', 'Parts', 'list', [['title', 'Part title', T], ['items', 'Entries', 'list', [['title', 'Title', T], ['when', 'Dates', T], ['text', 'Description', A], ['bullets', 'Bullet points', 'strings']]]]]]],
  ['Contact and social links', 'contact', [['title', 'Heading', T], ['text', 'Description', A], ['email', 'Email', T], ['copyLabel', 'Copy button', T], ['copiedLabel', 'After copying', T], ['links', 'Social and website links', 'list', linkFields], ['footer', 'Footer text', T]]],
];

const blank = fields => Object.fromEntries(fields.map(([k, , type]) => [k, type === 'list' || type === 'strings' ? [] : '']));

function fieldsInto(box, obj, fields, path) {
  for (const [key, label, type, extra] of fields) {
    const parts = key.split('.'), last = parts.pop();
    const target = parts.reduce((o, k) => (o[k] ||= {}), obj);
    box.append(field(target, last, label, type, extra, path + '.' + key));
  }
}
const open = new Set();
function group(title, path) {
  const d = el('details'); d.open = open.has(path);
  d.ontoggle = () => d.open ? open.add(path) : open.delete(path);
  d.append(el('summary', title)); return d;
}
function input(label, value, type, set) {
  const l = el('label', label), i = el(type === A ? 'textarea' : 'input');
  if (type === U) { i.type = 'text'; i.inputMode = 'url'; i.autocapitalize = 'off'; }
  i.value = value ?? ''; i.oninput = () => { set(i.value); changed(); };
  l.append(i); return l;
}
function field(obj, key, label, type, extra, path) {
  if (type === 'list') {
    const items = (obj[key] ||= []), d = group(`${label} (${items.length})`, path);
    items.forEach((item, n) => {
      const sub = group(item.title || item.label || item.big || `Item ${n + 1}`, `${path}.${n}`);
      fieldsInto(sub, item, extra, `${path}.${n}`);
      sub.append(tools(items, n, path)); d.append(sub);
    });
    const add = el('button', '+ Add'); add.type = 'button';
    add.onclick = () => { items.push(blank(extra)); open.add(path).add(`${path}.${items.length - 1}`); build(); changed(); };
    d.append(add); return d;
  }
  if (type === 'strings') {
    const items = (obj[key] ||= []), d = group(`${label} (${items.length})`, path);
    items.forEach((v, n) => { d.append(input(`${n + 1}.`, v, T, x => items[n] = x), tools(items, n, path)); });
    const add = el('button', '+ Add'); add.type = 'button';
    add.onclick = () => { items.push(''); build(); changed(); };
    d.append(add); return d;
  }
  if (type === I || type === 'video') return mediaField(obj, key, label, type, extra);
  return input(label, obj[key], type, v => obj[key] = v);
}
function tools(items, n, path) {
  const row = el('div', null, 'row');
  const b = (text, fn, cls) => { const x = el('button', text, cls); x.type = 'button'; x.onclick = () => { fn(); build(); changed(); }; row.append(x); return x; };
  const swap = m => { [items[n], items[m]] = [items[m], items[n]]; open.delete(`${path}.${n}`); open.delete(`${path}.${m}`); };
  b('↑ Up', () => swap(n - 1)).disabled = n === 0;
  b('↓ Down', () => swap(n + 1)).disabled = n === items.length - 1;
  b('Delete', () => { if (confirm('Delete this item?')) items.splice(n, 1); }, 'danger');
  return row;
}

function mediaField(obj, key, label, type, extra) {
  const box = el('div', null, 'media'); box.append(el('span', label));
  if (obj[key]) {
    const m = el(type === I ? 'img' : 'video'); m.src = obj[key]; m.alt = label;
    if (type !== I) { m.controls = true; m.preload = 'metadata'; m.playsInline = true; }
    box.append(m);
  }
  const row = el('div', null, 'row'), pick = el('label', obj[key] ? 'Replace' : 'Upload', 'file'), f = el('input');
  pick.style.margin = 0; f.type = 'file'; f.accept = type === I ? 'image/*' : 'video/mp4,video/webm,video/quicktime';
  f.onchange = async () => {
    const file = f.files[0]; if (!file) return; f.value = '';
    busy++; $('save').disabled = true;
    try {
      if (type === I) {
        const blob = await cropImage(file, extra?.square); if (!blob) return;
        obj[key] = await upload(blob);
      } else {
        const url = await upload(file);
        obj[key] = url;
        const poster = await frameFrom(file);
        if (poster) obj.poster = await upload(poster);
      }
      build(); say('Uploaded. Press Save to put it on your site.');
    } catch (e) { say(e.message, true); }
    finally { busy--; $('save').disabled = busy > 0; }
  };
  pick.append(f); row.append(pick);
  if (obj[key]) { const x = el('button', 'Remove', 'danger'); x.type = 'button'; x.onclick = () => { obj[key] = ''; build(); changed(); }; row.append(x); }
  box.append(row); return box;
}

async function upload(blob) {
  const total = Math.ceil(blob.size / CHUNK); let id = '', url = '';
  for (let i = 0; i < total; i++) {
    say(`Uploading… ${Math.round(i / total * 100)}%`);
    const q = new URLSearchParams({ id, index: i, total, size: blob.size, type: blob.type });
    ({ id, url } = await api('/api/upload?' + q, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: blob.slice(i * CHUNK, (i + 1) * CHUNK) }));
  }
  return url;
}

// A thumbnail taken from the video itself.
function frameFrom(file) {
  return new Promise(done => {
    const v = document.createElement('video'), src = URL.createObjectURL(file);
    const end = b => { URL.revokeObjectURL(src); clearTimeout(timer); done(b); };
    const timer = setTimeout(() => end(null), 8000);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onerror = () => end(null);
    v.onloadedmetadata = () => v.currentTime = Math.min(2, v.duration / 3);
    v.onseeked = () => {
      const k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
      c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(end, 'image/jpeg', .85);
    };
    v.src = src;
  });
}

/* Crop: pick a shape, zoom and drag, then use the result. */
function cropImage(file, square) {
  return new Promise((done, fail) => {
    const img = new Image(), src = URL.createObjectURL(file), c = $('crop'), g = c.getContext('2d');
    img.onerror = () => fail(new Error('That file is not a picture this phone can read. Use JPG or PNG.'));
    img.onload = () => {
      const own = img.width / img.height;
      let ratio = square ? 1 : own, x = 0, y = 0, last = null;
      const zoom = $('zoom'); zoom.value = 1;
      const draw = () => {
        const k = Math.max(c.width / img.width, c.height / img.height) * zoom.value, w = img.width * k, h = img.height * k;
        x = Math.min(0, Math.max(c.width - w, x)); y = Math.min(0, Math.max(c.height - h, y));
        g.clearRect(0, 0, c.width, c.height); g.drawImage(img, x, y, w, h);
      };
      const shape = r => {
        ratio = r; c.width = r >= 1 ? 1600 : Math.round(1600 * r); c.height = r >= 1 ? Math.round(1600 / r) : 1600;
        const k = Math.max(c.width / img.width, c.height / img.height) * zoom.value;
        x = (c.width - img.width * k) / 2; y = (c.height - img.height * k) / 2; draw();
      };
      $('ratios').replaceChildren(...[['Original', own], ['Square', 1], ['4:5', .8], ['16:9', 16 / 9], ['9:16', 9 / 16]].map(([name, r]) => {
        const b = el('button', name); b.type = 'button'; b.setAttribute('aria-pressed', r === ratio);
        b.onclick = () => { [...$('ratios').children].forEach(o => o.setAttribute('aria-pressed', o === b)); shape(r); };
        return b;
      }));
      zoom.oninput = draw;
      c.onpointerdown = e => { last = e; c.setPointerCapture(e.pointerId); };
      c.onpointermove = e => { if (!last) return; const s = c.width / Math.min(c.clientWidth, c.clientHeight * c.width / c.height); x += (e.clientX - last.clientX) * s; y += (e.clientY - last.clientY) * s; last = e; draw(); };
      c.onpointerup = c.onpointercancel = () => last = null;
      const close = result => { $('cropbox').hidden = true; URL.revokeObjectURL(src); done(result); };
      $('nocrop').onclick = () => close(null);
      $('useimg').onclick = () => c.toBlob(b => close(b), 'image/jpeg', .9);
      $('cropbox').hidden = false; shape(ratio);
    };
    img.src = src;
  });
}

function build() {
  const y = scrollY;
  $('form').replaceChildren(...SECTIONS.map(([title, key, fields], n) => {
    const d = group(title, 's' + n);
    fieldsInto(d, key ? (draft[key] ||= {}) : draft, fields, 's' + n);
    return d;
  }));
  scrollTo(0, y);
}

function showLogin(msg) { $('app').hidden = true; $('login').hidden = false; $('loginmsg').textContent = msg || ''; }
async function start() {
  try { await api('/api/session'); } catch (e) { return showLogin(token ? e.message : e.status === 503 ? e.message : ''); }
  if (draft) { $('login').hidden = true; $('app').hidden = false; return; }   // keep unsaved work after logging in again
  defaults = await (await fetch('/content.default.json', { cache: 'no-store' })).json();
  try { saved = await api('/api/content'); }
  catch (e) { if (e.status !== 404) return showLogin(e.message); saved = clone(defaults); }
  draft = clone(saved); $('login').hidden = true; $('app').hidden = false; build();
}

$('login').onsubmit = async e => {
  e.preventDefault(); $('loginmsg').textContent = 'Checking…';
  try {
    token = (await api('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: $('password').value }) })).token;
    try { sessionStorage.setItem('t', token); } catch {}
    $('password').value = ''; await start();
  } catch (err) { $('loginmsg').textContent = err.message; }
};
$('save').onclick = async () => {
  $('save').disabled = true; say('Saving…');
  try {
    const sent = clone(draft);
    await api('/api/content', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sent) });
    saved = sent; say('Saved. Your live site is updated.');
  } catch (e) { say(e.message, true); }
  $('save').disabled = busy > 0;
};
$('cancel').onclick = () => { if (dirty() && !confirm('Throw away unsaved changes?')) return; draft = clone(saved); build(); say('Changes cancelled.'); };
$('reset').onclick = () => { if (!confirm('Go back to the original website content? Nothing changes on the live site until you press Save.')) return; draft = clone(defaults); build(); say('Original content loaded. Press Save to publish it.'); };
$('undo').onclick = async () => {
  try { const p = await api('/api/previous'); if (dirty() && !confirm('Replace unsaved changes with the earlier save?')) return; draft = p; build(); say('Earlier version loaded. Press Save to publish it.'); }
  catch (e) { say(e.message, true); }
};
$('logout').onclick = () => { if (dirty() && !confirm('Log out and lose unsaved changes?')) return; try { sessionStorage.removeItem('t'); } catch {} token = ''; draft = null; showLogin(); };
$('preview').onclick = () => { $('previewbox').hidden = false; $('frame').src = '/?preview=1&t=' + Date.now(); };
$('closepreview').onclick = () => { $('previewbox').hidden = true; $('frame').src = 'about:blank'; };
addEventListener('message', e => { if (e.origin === location.origin && e.source === $('frame').contentWindow && e.data?.ready) e.source.postMessage({ content: draft }, location.origin); });
addEventListener('beforeunload', e => { if (draft && dirty()) e.preventDefault(); });
start();
