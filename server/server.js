// Finder server: the app's own "Find a recitation", run on a server the way the Yanbou Majlis bot works.
//
// The app on a phone has to download parts of the recording index for every search and run every step on the
// phone's processor. Here the same finder (js/finder.js, unchanged) runs in a browser on the server. The index parts
// and the speech model are downloaded once and stay loaded, so each search only does the matching itself.
// Because it is the app's own code, the answers are the same as in the app: same index, same checks, same cards.
//
//   POST /find   body: the clip (audio or video file, any type the browser can decode; the app sends 16 kHz WAV)
//                → {list, notes, verses, searched, vmFound, build, ms}   (list as the app keeps it: finderPack)
//   POST /learn  body: JSON, what a phone sends when its user answered "Was this right?" with sharing switched on
//                (js/learn.js learnPayload: sound points as numbers, the recording's code and place, the change, the level;
//                never audio) → {ok}. Checked for shape and rate, then saved to the repository's "learned" branch
//                (learned/inbox/DATE/…json) for the nightly check (tools/learn/verify.mjs). Nothing is trusted here.
//   GET  /health → {ok, build, pages, queue, learn}
//
// Settings (environment): SITE (default: the live app), PAGES (searches at once, default 2), PORT (default 7860),
// ORIGIN (allowed app origin for CORS, default *), FIND=0 (only /learn: no finder pages).
// Learning (a Space secret): GITHUB_TOKEN, a fine-grained token with "Contents: read and write" on this repository only.
// LEARN_REPO (default zainxali1390/tilawat-abdulbasit-adbusamad), LEARN_BRANCH (default learned), GITHUB_API (tests).
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = process.env.FIND === '0' ? {} : require('playwright');

const SITE = (process.env.SITE || 'https://zainxali1390.github.io/tilawat-abdulbasit-adbusamad/').replace(/\/?$/, '/');
const PAGES = +(process.env.PAGES || 2), PORT = +(process.env.PORT || 7860), ORIGIN = process.env.ORIGIN || '*';
const SITE_DIR = process.env.SITE_DIR || '';   // a local copy of the app (for tests): served instead of the live site
const MAX_BYTES = 60e6, SEARCH_MS = 240e3;
const FIND = process.env.FIND !== '0';
const GH = (process.env.GITHUB_API || 'https://api.github.com').replace(/\/$/, ''), TOKEN = process.env.GITHUB_TOKEN || '';
const LREPO = process.env.LEARN_REPO || 'zainxali1390/tilawat-abdulbasit-adbusamad', LBRANCH = process.env.LEARN_BRANCH || 'learned';

let browser = null, build = '', ready = false;
const idle = [], waiting = [];
let queued = 0;

async function openPage(ctx) {
  const p = await ctx.newPage();
  p.on('pageerror', e => console.warn('page error:', e.message));
  await p.goto(SITE + '#finder', { waitUntil: 'load', timeout: 120e3 });
  await p.waitForFunction(() => typeof finderRun === 'function' && typeof finderManifest === 'function', null, { timeout: 120e3 });
  await p.evaluate(async () => {
    S.lang = 'en'; save();
    /* keep what finderRender is given (the notes are not kept anywhere else) */
    const fr = finderRender;
    finderRender = (list, notes, verses, searched) => { window.__out = { notes: notes || [], verses: verses || null, searched }; return fr(list, notes, verses, searched) };
    const run = finderRun; finderRun = async (...a) => { window.__started = true; return run(...a) };
    await finderManifest();
    try { await loadQuran() } catch (e) { }
  });
  return p;
}

async function start() {
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  /* the page must never send its clips back to this server */
  if (SITE_DIR) await ctx.route(SITE + '**', r => {
    const u = new URL(r.request().url()); let f = path.join(SITE_DIR, decodeURIComponent(u.pathname.slice(new URL(SITE).pathname.length)) || 'index.html');
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    const ext = path.extname(f), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
    r.fulfill({ body: fs.readFileSync(f), contentType: types[ext] || 'application/octet-stream' });
  });
  await ctx.addInitScript(() => { window.__FINDER_SERVER_OFF = true });
  for (let i = 0; i < PAGES; i++) idle.push(await openPage(ctx));
  build = await idle[0].evaluate(() => FINDER.build || (FINDER.man && FINDER.man.built) || '');
  ready = true;
  console.log('finder server ready:', SITE, 'index', build, PAGES, 'pages');
  /* warm up: one search loads the speech model and the index parts most searches need */
  try { await search(silenceWav(6), 'warm') } catch (e) { }
  /* a new index or a new version of the app: reload the pages (checked every 10 minutes) */
  setInterval(async () => {
    try {
      const m = SITE_DIR ? JSON.parse(fs.readFileSync(path.join(SITE_DIR, 'fp/manifest.json'))) : await (await fetch(SITE + 'fp/manifest.json', { cache: 'no-store' })).json();
      if (m.built && m.built !== build && idle.length === PAGES) {
        console.log('new index', m.built, '- reloading');
        const ps = idle.splice(0);
        for (const p of ps) { try { await p.close() } catch (e) { } idle.push(await openPage(ctx)) }
        build = m.built;
      }
    } catch (e) { }
  }, 600e3);
}

function getPage() { return idle.length ? Promise.resolve(idle.pop()) : new Promise(r => waiting.push(r)) }
function putPage(p) { const w = waiting.shift(); if (w) w(p); else idle.push(p) }

async function search(buf, name) {
  const file = path.join(os.tmpdir(), 'clip-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + (name === 'warm' ? 'wav' : 'bin'));
  fs.writeFileSync(file, buf);
  queued++;
  const p = await getPage();
  queued--;
  const t0 = Date.now();
  try {
    await p.evaluate(() => FINDER.bg).catch(() => { });
    await p.evaluate(() => { finderLast = []; window.__out = null; window.__started = false; document.querySelector('#fResults').innerHTML = ''; try { localStorage.removeItem('abq-fcache') } catch (e) { } });
    await p.setInputFiles('#fFile', file);
    await p.waitForFunction(() => window.__started || FINDER.busy, null, { timeout: 30e3 });
    await p.waitForFunction(() => !FINDER.busy && window.__out, null, { timeout: SEARCH_MS, polling: 50 });
    /* verses still being added to a card in the background: wait a little for them, the cards are sent either way */
    await p.evaluate(() => Promise.race([FINDER.bg, new Promise(r => setTimeout(r, 15e3))])).catch(() => { });
    const out = await p.evaluate(() => ({
      list: JSON.parse(JSON.stringify(finderPack(finderLast))),
      notes: (window.__out && window.__out.notes) || [], verses: window.__out && window.__out.verses,
      searched: window.__out && window.__out.searched, vmFound: FINDER.vmFound || [], times: FINDER.times
    }));
    out.build = build; out.ms = Date.now() - t0;
    return out;
  } finally {
    try { fs.unlinkSync(file) } catch (e) { }
    putPage(p);
  }
}

function silenceWav(sec) {
  const sr = 16000, n = sr * sec, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round((Math.random() - .5) * 20), 44 + i * 2);
  return b;
}

/* ---------- learning (POST /learn) ---------- */
/* the same rules as tools/learn/verify.mjs wellFormed */
function learnCheck(p) {
  const num = (x, a, b) => typeof x === 'number' && isFinite(x) && x >= a && x <= b, b64 = (x, n) => typeof x === 'string' && x.length <= n && /^[A-Za-z0-9+/]*={0,2}$/.test(x);
  return !!p && p.v === 1 && ['ok', 'bad'].includes(p.kind) && typeof p.code === 'string' && p.code.length >= 3 && p.code.length <= 300 &&
    num(p.start, 0, 36000) && num(p.end, 0, 36000) && p.end >= p.start && num(p.clipA, 0, 3600) && num(p.clipB, 0, 3600) && num(p.k, 0.5, 2) && num(p.semis, -24, 24) &&
    ['confirmed', 'high', 'possible'].includes(p.level) && b64(p.lm, 60000) && p.lm.length > 0 && b64(p.lmc || '', 60000) &&
    (p.way === undefined || p.way === '' || /^[a-z]+:-?[\d.]+:[\d.]+$/.test(p.way)) && (p.from === undefined || num(p.from, 0, 3600)) &&
    typeof p.device === 'string' && /^[0-9a-f]{18}$/.test(p.device) && (p.app === undefined || (typeof p.app === 'string' && p.app.length <= 40));
}
/* at most 30 a day from one phone and 100 from one address */
const LIMITS = { device: 30, ip: 100 }, counts = new Map();
function learnRate(key, max) { const day = new Date().toISOString().slice(0, 10), k = day + '|' + key, n = (counts.get(k) || 0) + 1;
  if (counts.size > 50000) for (const x of counts.keys()) if (!x.startsWith(day)) counts.delete(x);
  if (n > max) return false; counts.set(k, n); return true }
async function gh(method, url, body) {
  const r = await fetch(GH + url, { method, headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'abq-finder-server', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); return { status: r.status, j };
}
let branchReady = false, chain = Promise.resolve();
async function learnStore(p) {
  if (!branchReady) {
    const b = await gh('GET', `/repos/${LREPO}/git/ref/heads/${LBRANCH}`);
    if (b.status === 404) {
      const repo = await gh('GET', `/repos/${LREPO}`), def = await gh('GET', `/repos/${LREPO}/git/ref/heads/${repo.j.default_branch}`);
      const c = await gh('POST', `/repos/${LREPO}/git/refs`, { ref: 'refs/heads/' + LBRANCH, sha: def.j.object.sha });
      if (c.status >= 300 && c.status !== 422) throw new Error('branch ' + c.status);
    } else if (b.status >= 300) throw new Error('branch ' + b.status);
    branchReady = true;
  }
  const day = new Date().toISOString().slice(0, 10), name = `learned/inbox/${day}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
  const r = await gh('PUT', `/repos/${LREPO}/contents/${name}`, { message: `learn: ${p.kind} ${day}`, content: Buffer.from(JSON.stringify(p)).toString('base64'), branch: LBRANCH });
  if (r.status >= 300) throw new Error('save ' + r.status);
  return name;
}
function learnPost(req, res) {
  const chunks = []; let n = 0, over = false;
  /* too large: answered at once, the rest of the body is read and dropped */
  req.on('data', c => { n += c.length; if (over) return; if (n > 200e3) { over = true; chunks.length = 0; send(res, 413, { error: 'too large' }) } else chunks.push(c) });
  req.on('end', () => {
    if (over) return;
    if (!TOKEN) return send(res, 503, { error: 'learning is not set up' });
    let p; try { p = JSON.parse(Buffer.concat(chunks).toString()) } catch (e) { return send(res, 400, { error: 'not JSON' }) }
    if (!learnCheck(p)) return send(res, 400, { error: 'not well formed' });
    /* only the fields the nightly check reads are kept */
    const keep = {}; for (const k of ['v', 'app', 'kind', 'code', 'start', 'end', 'clipA', 'clipB', 'k', 'semis', 'level', 'lm', 'lmc', 'way', 'from', 'device']) if (p[k] !== undefined) keep[k] = p[k];
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (!learnRate('d' + p.device, LIMITS.device) || !learnRate('i' + ip, LIMITS.ip)) return send(res, 429, { error: 'too many today' });
    chain = chain.then(() => learnStore(keep)).then(() => send(res, 200, { ok: true }), e => { console.warn('learn save failed:', e.message); send(res, 503, { error: 'not saved' }) });
  });
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
  res.end(JSON.stringify(obj));
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/health'))) return send(res, 200, { ok: ready, build, pages: PAGES, idle: idle.length, queue: queued, learn: !!TOKEN });
  if (req.method === 'POST' && req.url.startsWith('/learn')) return learnPost(req, res);
  if (req.method !== 'POST' || !req.url.startsWith('/find')) return send(res, 404, { error: 'not found' });
  if (!ready) return send(res, 503, { error: 'starting' });
  const chunks = []; let n = 0, over = false;
  req.on('data', c => { n += c.length; if (n > MAX_BYTES) { over = true; req.destroy() } else chunks.push(c) });
  req.on('end', async () => {
    if (over) return send(res, 413, { error: 'too large' });
    try { send(res, 200, await search(Buffer.concat(chunks), 'clip')) }
    catch (e) { console.warn('search failed:', e.message); send(res, 500, { error: String(e.message).slice(0, 200) }) }
  });
}).listen(PORT, () => console.log('listening on', PORT));

if (FIND) start().catch(e => { console.error('start failed', e); process.exit(1) });
else console.log('learning only (FIND=0)');
