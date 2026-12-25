import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';

const dir = mkdtempSync(join(tmpdir(), 'toy-')), sent = [], updates = [];
let app, base, bot, n = 0;
const plus = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
class Client {
  cookie = '';
  async req(method, path, body, headers = {}) {
    const r = await fetch(base + '/api' + path, { method, headers: { ...(method === 'GET' ? {} : { 'content-type': 'application/json' }), cookie: this.cookie, ...headers }, body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body || {}) });
    const c = r.headers.get('set-cookie'); if (c) this.cookie = c.split(';')[0];
    return { code: r.status, ...(await r.json()) };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b); }
}
const W = (o = {}) => ({ groom: 'Айбек', bride: 'Аружан', date: plus(200), approx: 0, format: 'single', guests: 200, per_head: 20000, budget: {}, time: '18:00', lang: 'both', style: 'barqyt', ...o });
const phone = () => '+7701' + String(1000000 + ++n);
async function couple(o) { const c = new Client(); c.phone = phone(); const r = await c.post('/register', { role: 'couple', phone: c.phone, password: 'password1', agree: true, wedding: W(o) }); assert.equal(r.code, 200, r.error); return c; }
const admin = new Client();
async function vendor(category, o = {}, ok = true) {
  const v = new Client(); v.phone = phone(); v.name = o.name || 'Подрядчик ' + n;
  const r = await v.post('/register', { role: 'vendor', phone: v.phone, password: 'password1', agree: true, name: v.name, vendor: { category, ...o } }); assert.equal(r.code, 200, r.error);
  if (ok) { const x = (await admin.get('/admin')).vendors.find(x => x.name === v.name); assert.equal((await admin.post('/admin/vendors/' + x.id, { status: 'ok' })).code, 200); }
  return v;
}
const place = (c, category, max = 500000, note = '') => c.post('/orders', { items: [{ category, max, note }] });
const offersOf = async (c, cat) => (await c.get('/couple')).orders.find(o => o.category === cat).offers;

before(async () => {
  bot = http.createServer(async (q, s) => { let b = ''; for await (const c of q) b += c; if (q.url.endsWith('/sendMessage')) sent.push(JSON.parse(b)); s.setHeader('content-type', 'application/json'); const r = q.url.endsWith('/getUpdates') ? updates.splice(0) : {}; setTimeout(() => s.end(JSON.stringify({ ok: true, result: r })), 30); });
  await new Promise(r => bot.listen(0, r));
  app = createApp({ dbPath: join(dir, 't.db'), adminPass: 'admin-password', tgToken: 'T', tgBot: 'toy_bot', tgApi: `http://127.0.0.1:${bot.address().port}` });
  await new Promise(r => app.server.listen(0, r)); base = `http://127.0.0.1:${app.server.address().port}`;
  assert.equal((await admin.post('/admin/login', { password: 'admin-password' })).code, 200);
});
after(async () => { app.server.closeAllConnections(); await new Promise(r => app.server.close(r)); bot.closeAllConnections(); bot.close(); rmSync(dir, { recursive: true }); });

let A, V1, V2;
test('путь: заявка, отклики, торг, выбор, контакты', async () => {
  A = await couple(); V1 = await vendor('Тамада'); V2 = await vendor('Тамада');
  assert.equal((await place(A, 'Тамада', 500000, 'на казахском')).code, 200);
  const feed = (await V1.get('/vendor')).feed; assert.equal(feed.length, 1);
  // подрядчик не видит, чья это заявка
  assert.ok(!/Айбек|Аружан|7701|phone|token|venue/.test(JSON.stringify(feed)));
  assert.equal((await V1.post(`/orders/${feed[0].id}/offer`, { price: 600000, msg: 'Два языка' })).code, 200);
  assert.equal((await V2.post(`/orders/${feed[0].id}/offer`, { price: 480000 })).code, 200);
  let L = await offersOf(A, 'Тамада'); assert.deepEqual(L.map(o => o.price), [480000, 600000]); assert.ok(L.every(o => !o.phone));
  // чужих цен подрядчик не видит
  assert.ok(!JSON.stringify(await V1.get('/vendor')).includes('480000'));
  const hi = L[1];
  assert.equal((await A.post(`/offers/${hi.id}/ask`, { price: 700000 })).code, 400);
  assert.equal((await A.post(`/offers/${hi.id}/ask`, { price: 450000 })).code, 200);
  const m = (await V1.get('/vendor')).mine[0]; assert.equal(m.ask, 450000); assert.equal(m.phone, null);
  assert.equal((await V1.post(`/offers/${m.oid}/accept`, { price: 400000 })).code, 409);
  assert.equal((await V1.post(`/offers/${m.oid}/accept`, { price: 450000 })).code, 200);
  // нельзя выбрать по устаревшей цене
  assert.equal((await A.post(`/offers/${hi.id}/pick`, { price: 600000 })).code, 409);
  assert.equal((await A.post(`/offers/${hi.id}/pick`, { price: 450000 })).code, 200);
  L = await offersOf(A, 'Тамада'); assert.equal(L.length, 1); assert.equal('+' + L[0].phone, V1.phone);
  const won = (await V1.get('/vendor')).mine[0]; assert.equal(won.fstatus, 'won'); assert.equal('+' + won.phone, A.phone);
  const lost = (await V2.get('/vendor')).mine[0]; assert.equal(lost.fstatus, 'lost'); assert.equal(lost.phone, null); assert.equal(lost.couple, null);
  assert.equal((await A.post(`/offers/${(await offersOf(A, 'Тамада'))[0].id}/pick`, { price: 450000 })).code, 409);
});
test('отзыв победителя снова открывает заявку, проигравший возвращается', async () => {
  await V1.post(`/offers/${(await V1.get('/vendor')).mine[0].oid}/withdraw`);
  const o = (await A.get('/couple')).orders[0]; assert.equal(o.status, 'open'); assert.deepEqual(o.offers.map(f => f.price), [480000]);
});
test('новые условия: выбрать можно только после подтверждения цены', async () => {
  const w = (await A.get('/couple')).wedding;
  assert.equal((await A.req('PUT', '/wedding', { ...w, guests: 300 })).code, 200);
  const f = (await offersOf(A, 'Тамада'))[0]; assert.equal(f.stale, 1);
  assert.equal((await A.post(`/offers/${f.id}/pick`, { price: f.price })).code, 409);
  await V2.post(`/orders/${(await V2.get('/vendor')).mine[0].id}/offer`, { price: 520000 });
  assert.equal((await A.post(`/offers/${f.id}/pick`, { price: 520000 })).code, 200);
});
test('чужое не доступно', async () => {
  const B = await couple({ groom: 'Чужой' }), f = (await offersOf(A, 'Тамада'))[0], o = (await A.get('/couple')).orders[0];
  for (const x of ['pick', 'unpick', 'hide', 'ask']) assert.equal((await B.post(`/offers/${f.id}/${x}`, { price: 1000 })).code, 404, x);
  assert.equal((await B.post(`/orders/${o.id}/close`)).code, 404);
  assert.equal((await V1.post(`/offers/${f.id}/withdraw`)).code, 404);
  assert.equal((await V1.get('/couple')).code, 403); assert.equal((await B.get('/vendor')).code, 403); assert.equal((await B.get('/admin')).code, 401); assert.equal((await new Client().get('/couple')).code, 401);
  await A.post('/guests', { guests: [{ name: 'Болат', count: 4 }] }); const g = (await A.get('/couple')).guests[0];
  assert.equal((await B.post(`/guests/${g.id}/delete`)).code, 404);
});
test('непроверенный подрядчик не видит заявок, маленький зал не получает большой той', async () => {
  const P = await vendor('Тойхана', { capacity: 100 }, false); await place(A, 'Тойхана', 4000000);
  assert.equal((await P.get('/vendor')).feed.length, 0);
  const id = (await A.get('/couple')).orders.find(o => o.category === 'Тойхана').id;
  assert.equal((await P.post(`/orders/${id}/offer`, { price: 100000 })).code, 403);
  const x = (await admin.get('/admin')).vendors.find(v => v.name === P.name); await admin.post('/admin/vendors/' + x.id, { status: 'ok' });
  assert.equal((await P.get('/vendor')).feed.length, 0);
  await P.req('PUT', '/vendor', { name: P.name, category: 'Тойхана', capacity: 500 }); assert.equal((await P.get('/vendor')).feed.length, 1);
  assert.equal((await V1.post(`/orders/${id}/offer`, { price: 100000 })).code, 404);
});
test('гость отвечает по ссылке и видит только своё', async () => {
  const d = await A.get('/couple'), g = d.guests[0], X = new Client(), i = await X.get('/invite/' + g.token);
  assert.equal(i.guest.name, 'Болат'); assert.ok(!/budget|per_head|phone|guests/.test(JSON.stringify(i.wedding)));
  assert.equal((await X.post(`/invite/${g.token}/rsvp`, { answer: 'yes', coming: 9 })).code, 400);
  assert.equal((await X.post(`/invite/${g.token}/rsvp`, { answer: 'yes', coming: 3 })).code, 200);
  assert.equal((await A.get('/couple')).guests[0].coming, 3);
  assert.equal((await X.get('/invite/' + d.wedding.token)).guest, null);
  assert.equal((await X.post(`/invite/${d.wedding.token}/rsvp`, { answer: 'yes' })).code, 400);
  assert.equal((await X.get('/invite/nonexistent-token')).code, 404);
});
test('примерная дата: заявку разместить нельзя', async () => { const C = await couple({ approx: 1 }); assert.equal((await place(C, 'Тамада')).code, 400); });
test('защита запросов', async () => {
  const X = new Client();
  assert.equal((await A.req('POST', '/orders', '{}', { 'content-type': 'text/plain' })).code, 415);
  assert.equal((await A.req('POST', '/logout', {}, { origin: 'https://evil.example' })).code, 403);
  assert.equal((await X.post('/login', '[]')).code, 400); assert.equal((await X.post('/login', '{')).code, 400);
  assert.equal((await A.req('PUT', '/wedding', { ...W(), map: 'javascript:alert(1)' })).code, 400);
  assert.equal((await A.req('PUT', '/wedding', { ...W(), date: '2027-02-31' })).code, 400);
  for (const v of ['1e3x', -5, 1.5, null]) assert.equal((await A.req('PUT', '/wedding', { ...W(), guests: v })).code, 400, String(v));
  assert.equal((await X.post('/register', { role: 'couple', phone: A.phone, password: 'password1', agree: true, wedding: W() })).code, 409);
  assert.equal((await X.post('/register', { role: 'vendor', phone: phone(), password: 'password1', name: 'x', vendor: { category: 'Тамада' } })).code, 400);
  for (const p of ['/../server.js', '/%2e%2e/server.js', '/.env', '/package.json']) assert.ok(!(await (await fetch(base + p)).text()).includes('createApp'), p);
  const w = await fetch(base + '/art/seal.webp'); assert.equal(w.headers.get('content-type'), 'image/webp'); assert.equal(Buffer.from(await w.arrayBuffer()).subarray(8, 12).toString(), 'WEBP');
  const v = await fetch(base + '/art/seal.webp', { headers: { range: 'bytes=8-11' } }); assert.equal(v.status, 206); assert.equal(await v.text(), 'WEBP');
  assert.equal((await fetch(base + '/art/seal.webp', { headers: { range: 'bytes=99999999-' } })).status, 416);
  const r = await fetch(base + '/'); assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
});
test('Telegram: подключение и уведомление', async () => {
  const { link } = await V2.post('/telegram'), code = link.split('start=')[1]; assert.ok(link.startsWith('https://t.me/toy_bot'));
  updates.push({ update_id: 1, message: { chat: { id: 77 }, text: '/start ' + code } });
  for (let i = 0; i < 50 && (await V2.get('/vendor')).telegram !== 'on'; i++) await new Promise(r => setTimeout(r, 40));
  assert.equal((await V2.get('/vendor')).telegram, 'on');
  await A.post(`/offers/${(await offersOf(A, 'Тамада'))[0].id}/unpick`); await new Promise(r => setTimeout(r, 100));
  assert.ok(sent.some(m => m.chat_id === '77' && /отменила выбор/.test(m.text)));
});
test('сброс пароля, смена пароля, удаление кабинета', async () => {
  const { password } = await admin.post('/admin/reset', { phone: V1.phone }); assert.equal((await V1.get('/vendor')).code, 401);
  assert.equal((await V1.post('/login', { phone: V1.phone, password: 'password1' })).code, 401);
  assert.equal((await V1.post('/login', { phone: V1.phone.replace('+7', '8'), password })).code, 200);
  assert.equal((await V1.post('/password', { old: 'нет', password: 'password2' })).code, 403);
  assert.equal((await V1.post('/password', { old: password, password: 'password2' })).code, 200); assert.equal((await V1.get('/vendor')).code, 200);
  assert.equal((await A.post('/delete-account', { password: 'нет' })).code, 403);
  assert.equal((await A.post('/delete-account', { password: 'password1' })).code, 200); assert.equal((await A.get('/couple')).code, 401);
  assert.equal(app.db.get("SELECT count(*) n FROM weddings WHERE groom='Айбек' AND approx=0").n, 0); assert.equal(app.db.get('SELECT count(*) n FROM guests').n, 0);
  assert.match((await V2.get('/events')).events[0].text, /удалила заявку/);
});
test('подбор пароля ограничен', async () => { const X = new Client(); let c; for (let i = 0; i < 12; i++) c = (await X.post('/login', { phone: '+77019999999', password: 'x' })).code; assert.equal(c, 429); });

test('старая база получает способ открытия приглашения', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { openDb } = await import('../lib/db.js'), { mkdtempSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path');
  const p = join(mkdtempSync(join(tmpdir(), 'toy-')), 'old.db'); openDb(p).close();
  const raw = new DatabaseSync(p); raw.exec('ALTER TABLE weddings DROP COLUMN opening'); raw.close();
  const db = openDb(p); assert.ok(db.all('PRAGMA table_info(weddings)').some(c => c.name === 'opening')); db.close();
});
