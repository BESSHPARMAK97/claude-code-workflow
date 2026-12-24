import http from 'node:http';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { openDb } from './lib/db.js';
import { sha } from './lib/auth.js';
import { telegram } from './lib/telegram.js';
import { makeApi, Err } from './lib/api.js';

const PUB = join(dirname(fileURLToPath(import.meta.url)), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

export function createApp({ dbPath, adminPass, origin = '', trustProxy = false, operator = '', tgToken, tgBot, tgApi }) {
  const db = openDb(dbPath), tg = telegram({ db, token: tgToken, bot: tgBot, api: tgApi }), api = makeApi({ db, tg, adminPass });
  const secure = origin.startsWith('https://'), CK = secure ? '__Host-sid' : 'sid';
  const files = new Map(readdirSync(PUB, { recursive: true }).filter(f => extname(f)).map(f => { const buf = readFileSync(join(PUB, f)); const pic = /\.(webp|mp4|webm)$/.test(f); return ['/' + f.replaceAll('\\', '/'), { buf, gz: pic ? null : gzipSync(buf), cache: pic ? 'public, max-age=86400' : 'no-cache', type: TYPES[extname(f)] || 'application/octet-stream', tag: `"${sha(buf).slice(0, 20)}"` }]; }));

  const server = http.createServer(async (req, res) => {
    const path = (req.url || '/').split('?')[0];
    const H = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', ...(secure ? { 'strict-transport-security': 'max-age=31536000' } : {}) };
    const json = (code, data) => { res.writeHead(code, { ...H, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      if (path === '/health') { db.get('SELECT 1'); return json(200, { ok: true }); }
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'Нет такого адреса' });
        const f = files.get(path) || (extname(path) ? null : files.get('/index.html'));
        if (!f) return json(404, { error: 'Не найдено' });
        const h = { ...H, 'content-type': f.type, etag: f.tag, 'cache-control': f.cache, vary: 'accept-encoding', 'content-security-policy': CSP };
        // личные приглашения и кабинеты не должны попадать в поиск
        if (/^\/(i|cabinet|admin)(\/|$)/.test(path)) h['x-robots-tag'] = 'noindex';
        if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); return res.end(); }
        // iPhone просит видео частями
        const rg = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); h['accept-ranges'] = 'bytes';
        if (rg && !f.gz) {
          const a = +rg[1], z = Math.min(rg[2] ? +rg[2] : Infinity, f.buf.length - 1);
          if (a > z) { res.writeHead(416, { ...h, 'content-range': `bytes */${f.buf.length}` }); return res.end(); }
          res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${z}/${f.buf.length}`, 'content-length': z - a + 1 }); return res.end(req.method === 'HEAD' ? undefined : f.buf.subarray(a, z + 1));
        }
        const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (gz) h['content-encoding'] = 'gzip';
        res.writeHead(200, h); return res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.buf);
      }
      let body = {};
      if (req.method !== 'GET') {
        // защита от запросов с чужих сайтов: только JSON и только со своего адреса
        if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Err(415, 'Нужен JSON');
        const o = req.headers.origin; if (o && o !== (origin || `http://${req.headers.host}`)) throw new Err(403, 'Чужой адрес');
        const parts = []; let n = 0;
        for await (const c of req) { n += c.length; if (n > 200_000) throw new Err(413, 'Слишком большой запрос'); parts.push(c); }
        try { body = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { throw new Err(400, 'Запрос не читается'); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Err(400, 'Запрос не читается');
      }
      const sid = Object.fromEntries((req.headers.cookie || '').split(/;\s*/).map(c => c.split('=')))[CK];
      const s = sid && db.get('SELECT * FROM sessions WHERE hash=? AND expires>?', sha(sid), Date.now());
      const cookie = (v, age) => res.setHeader('set-cookie', `${CK}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`);
      const ctx = {
        ip: (trustProxy && (req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress,
        user: s?.user_id ? db.get('SELECT * FROM users WHERE id=?', s.user_id) : null, admin: !!s?.admin,
        setCookie(t, age) { if (sid) db.run('DELETE FROM sessions WHERE hash=?', sha(sid)); cookie(t, age); },
        dropSession() { if (sid) db.run('DELETE FROM sessions WHERE hash=?', sha(sid)); cookie('', 0); },
      };
      if (path === '/api/site') return json(200, { operator });
      json(200, await api(ctx, req.method, path, body));
    } catch (e) {
      if (!(e instanceof Err)) console.error(e);
      if (!res.headersSent) json(e instanceof Err ? e.code : 500, { error: e instanceof Err ? e.message : 'Ошибка на сайте. Попробуйте ещё раз' }); else res.end();
    }
  });
  server.on('close', () => { tg.stop(); db.close(); });
  return { server, db };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const E = process.env, dbPath = E.DB_PATH || './data/toy.db';
  mkdirSync(dirname(dbPath), { recursive: true });
  if (E.ADMIN_PASSWORD && E.ADMIN_PASSWORD.length < 12) { console.error('ADMIN_PASSWORD: нужно от 12 символов'); process.exit(1); }
  const { server } = createApp({ dbPath, adminPass: E.ADMIN_PASSWORD, origin: E.ORIGIN || '', trustProxy: E.TRUST_PROXY === '1', operator: E.OPERATOR || '', tgToken: E.TG_TOKEN, tgBot: E.TG_BOT });
  const port = Number(E.PORT) || 3000;
  server.listen(port, () => console.log(`Сайт работает: http://localhost:${port}`));
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); });
}
