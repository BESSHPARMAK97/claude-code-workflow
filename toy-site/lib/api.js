import { token, sha, hashPass, checkPass, samePass, normPhone, limiter } from './auth.js';
import { FORMATS, CATS, ITEMS } from '../public/budget.js';

export class Err extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = msg => { throw new Err(400, msg); };
const DAY = 864e5;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty' }).format(new Date());

const str = (v, max, name, req = false) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (req && !s) bad(`Заполните поле «${name}»`);
  if (s.length > max) bad(`Слишком длинно: «${name}»`);
  return s;
};
const int = (v, lo, hi, name) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) bad(`Проверьте число: «${name}»`); return n; };
const one = (v, list, name) => list.includes(v) ? v : bad(`Выберите: «${name}»`);
const url = (v, name) => { const s = str(v, 500, name); if (s && !/^https:\/\/[^\s"'<>]+$/.test(s)) bad(`Ссылка «${name}» должна начинаться с https://`); return s; };
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const money = (v, name) => int(v, 1000, 200_000_000, name);

export function makeApi({ db, tg, adminPass }) {
  // по адресу мягче: у мобильных операторов сотни людей выходят с одного
  const loginOk = limiter(10, 15 * 60e3), ipOk = limiter(100, 15 * 60e3), regOk = limiter(40, 3600e3), rsvpOk = limiter(60, 3600e3);

  const notify = (userId, text, tab = '') => {
    db.run('INSERT INTO events(user_id,text,tab) VALUES(?,?,?)', userId, text, tab);
    const chat = db.get('SELECT tg_chat FROM users WHERE id=?', userId)?.tg_chat;
    if (chat) tg.send(chat, text);
  };
  const session = (ctx, userId, admin = 0) => {
    const t = token(32), days = admin ? 1 : 30;
    db.run('DELETE FROM sessions WHERE expires<?', Date.now());
    db.run('INSERT INTO sessions(hash,user_id,admin,expires) VALUES(?,?,?,?)', sha(t), userId, admin, Date.now() + days * DAY);
    ctx.setCookie(t, days * 86400);
  };
  const need = role => ctx => {
    if (role === 'admin') { if (!ctx.admin) throw new Err(401, 'Нужен вход администратора'); return; }
    if (!ctx.user) throw new Err(401, 'Войдите в кабинет');
    if (role && ctx.user.role !== role) throw new Err(403, 'Это действие не для вашего кабинета');
  };

  // --- свадьба ---
  function readWedding(b) {
    if (!isDate(b.date)) bad('Укажите дату тоя');
    if (b.date < today()) bad('Дата тоя уже прошла');
    if (Date.parse(b.date) > Date.now() + 4 * 366 * DAY) bad('Слишком далёкая дата');
    const time = str(b.time, 5, 'Начало') || '18:00'; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) bad('Проверьте время начала');
    const budget = {};
    if (b.budget && typeof b.budget === 'object') for (const it of ITEMS) if (b.budget[it.k] != null) budget[it.k] = int(b.budget[it.k], 0, 200_000_000, it.name);
    return {
      groom: str(b.groom, 60, 'Имя жениха', true), bride: str(b.bride, 60, 'Имя невесты', true),
      date: b.date, approx: b.approx ? 1 : 0, format: one(b.format, Object.keys(FORMATS), 'Формат'),
      guests: int(b.guests, 2, 3000, 'Гости'), per_head: int(b.per_head, 1000, 500_000, 'Цена за гостя'), budget: JSON.stringify(budget),
      time, hosts: str(b.hosts, 120, 'Кто приглашает'), venue: str(b.venue, 120, 'Тойхана'), address: str(b.address, 200, 'Адрес'),
      map: url(b.map, 'Карта 2GIS'), lang: one(b.lang || 'both', ['kk', 'ru', 'both'], 'Язык'), style: str(b.style, 20, 'Дизайн') || 'barqyt',
      opening: one(b.opening || 'yurt', ['yurt', 'sew', 'envelope', 'aqqu', 'stars', 'shashu'], 'Открытие'),
    };
  }
  const W = ['groom', 'bride', 'date', 'approx', 'format', 'guests', 'per_head', 'budget', 'time', 'hosts', 'venue', 'address', 'map', 'lang', 'style', 'opening'];
  const wedding = u => db.get('SELECT * FROM weddings WHERE user_id=?', u.id);

  function readVendor(b) {
    return {
      category: one(b.category, CATS, 'Категория'), about: str(b.about, 600, 'О себе'), link: url(b.link, 'Ссылка на работы'),
      price_from: int(b.price_from || 0, 0, 200_000_000, 'Цена от'), capacity: int(b.capacity || 0, 0, 5000, 'Вместимость'),
    };
  }

  const orderFor = (ctx, id) => db.get('SELECT o.* FROM orders o JOIN weddings w ON w.id=o.wedding_id WHERE o.id=? AND w.user_id=?', id, ctx.user.id) || (() => { throw new Err(404, 'Заявка не найдена'); })();
  const coupleOffer = (ctx, id) => db.get(`SELECT f.*, o.category, o.status AS ostatus, o.wedding_id FROM offers f JOIN orders o ON o.id=f.order_id JOIN weddings w ON w.id=o.wedding_id WHERE f.id=? AND w.user_id=?`, id, ctx.user.id) || (() => { throw new Err(404, 'Отклик не найден'); })();
  const vendorOffer = (ctx, id) => db.get(`SELECT f.*, o.category, o.status AS ostatus, w.user_id AS couple, w.date FROM offers f JOIN orders o ON o.id=f.order_id JOIN weddings w ON w.id=o.wedding_id WHERE f.id=? AND f.vendor_id=?`, id, ctx.user.id) || (() => { throw new Err(404, 'Отклик не найден'); })();
  const vendorName = id => db.get('SELECT name FROM users WHERE id=?', id).name;
  const fitVendors = o => db.all(`SELECT v.user_id FROM vendors v WHERE v.category=? AND v.status='ok' AND (v.capacity=0 OR v.category<>'Тойхана' OR v.capacity>=?)`, o.category, o.guests);

  const R = [];
  const on = (method, path, role, fn) => R.push({ method, re: new RegExp('^/api' + path.replace(/:id/g, '(\\d+)').replace(/:token/g, '([\\w-]{10,60})') + '$'), guard: role === 'any' ? () => {} : need(role), fn });

  // --- вход ---
  on('POST', '/register', 'any', async (ctx, b) => {
    if (!regOk(ctx.ip)) throw new Err(429, 'Слишком много регистраций. Попробуйте через час');
    const role = one(b.role, ['couple', 'vendor'], 'Кто вы');
    const phone = normPhone(b.phone) || bad('Проверьте номер: нужен казахстанский мобильный, например +7 701 123 45 67');
    if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 200) bad('Пароль: от 8 символов');
    if (b.agree !== true) bad('Нужно согласие на обработку данных');
    const w = role === 'couple' ? readWedding(b.wedding || {}) : null, v = role === 'vendor' ? readVendor(b.vendor || {}) : null;
    const name = role === 'couple' ? `${w.groom} и ${w.bride}` : str(b.name, 80, 'Название или имя', true);
    const pass = await hashPass(b.password);
    if (db.get('SELECT 1 FROM users WHERE phone=?', phone)) throw new Err(409, 'Этот номер уже зарегистрирован. Войдите в кабинет');
    const id = db.tx(() => {
      const id = Number(db.run('INSERT INTO users(role,phone,name,pass) VALUES(?,?,?,?)', role, phone, name, pass).lastInsertRowid);
      if (w) db.run(`INSERT INTO weddings(user_id,token,${W}) VALUES(?,?,${W.map(() => '?')})`, id, token(12), ...W.map(k => w[k]));
      else db.run('INSERT INTO vendors(user_id,category,about,link,price_from,capacity) VALUES(?,?,?,?,?,?)', id, v.category, v.about, v.link, v.price_from, v.capacity);
      return id;
    });
    session(ctx, id);
    return { role };
  });
  on('POST', '/login', 'any', async (ctx, b) => {
    const phone = normPhone(b.phone) || '';
    if (!ipOk(ctx.ip) || !loginOk('p' + phone)) throw new Err(429, 'Слишком много попыток. Подождите 15 минут');
    const u = db.get('SELECT * FROM users WHERE phone=?', phone);
    if (!await checkPass(String(b.password ?? '').slice(0, 200), u?.pass)) throw new Err(401, 'Неверный номер или пароль');
    session(ctx, u.id);
    return { role: u.role };
  });
  on('POST', '/logout', 'any', ctx => { ctx.dropSession(); return {}; });
  on('GET', '/me', 'any', ctx => ({
    user: ctx.user && { role: ctx.user.role, name: ctx.user.name, phone: ctx.user.phone }, admin: ctx.admin,
    unseen: ctx.user ? db.get('SELECT count(*) n FROM events WHERE user_id=? AND seen=0', ctx.user.id).n : 0,
  }));
  on('POST', '/password', undefined, async (ctx, b) => {
    if (!loginOk('c' + ctx.user.id)) throw new Err(429, 'Слишком много попыток. Подождите 15 минут');
    if (!await checkPass(String(b.old ?? '').slice(0, 200), ctx.user.pass)) throw new Err(403, 'Старый пароль не подошёл');
    if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 200) bad('Пароль: от 8 символов');
    db.run('UPDATE users SET pass=? WHERE id=?', await hashPass(b.password), ctx.user.id);
    db.run('DELETE FROM sessions WHERE user_id=?', ctx.user.id); session(ctx, ctx.user.id);
    return {};
  });
  on('POST', '/delete-account', undefined, async (ctx, b) => {
    if (!loginOk('c' + ctx.user.id)) throw new Err(429, 'Слишком много попыток. Подождите 15 минут');
    if (!await checkPass(String(b.password ?? '').slice(0, 200), ctx.user.pass)) throw new Err(403, 'Пароль не подошёл');
    db.tx(() => {
      if (ctx.user.role === 'couple') for (const f of db.all(`SELECT f.vendor_id, o.category, w.date FROM offers f JOIN orders o ON o.id=f.order_id JOIN weddings w ON w.id=o.wedding_id WHERE w.user_id=? AND f.status IN('new','won')`, ctx.user.id)) notify(f.vendor_id, `Пара удалила заявку: ${f.category}, ${ru(f.date)}`, 'mine');
      else for (const f of db.all(`SELECT f.order_id, f.status, o.category, w.user_id c FROM offers f JOIN orders o ON o.id=f.order_id JOIN weddings w ON w.id=o.wedding_id WHERE f.vendor_id=? AND f.status='won'`, ctx.user.id)) { reopen(f.order_id); notify(f.c, `Подрядчик удалил аккаунт: ${f.category}. Заявка снова открыта`, 'order'); }
      db.run('DELETE FROM users WHERE id=?', ctx.user.id);
    });
    ctx.dropSession(); return {};
  });
  on('GET', '/events', undefined, ctx => {
    const L = db.all('SELECT id,text,tab,seen,created FROM events WHERE user_id=? ORDER BY id DESC LIMIT 40', ctx.user.id);
    db.run('UPDATE events SET seen=1 WHERE user_id=? AND seen=0', ctx.user.id);
    return { events: L };
  });
  on('POST', '/telegram', undefined, ctx => {
    if (!tg.on) throw new Err(503, 'Telegram пока не подключён');
    const code = token(12); db.run('UPDATE users SET tg_code=? WHERE id=?', code, ctx.user.id);
    return { link: tg.link(code) };
  });

  const ru = iso => new Date(iso + 'T00:00Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const reopen = orderId => {
    db.run("UPDATE orders SET status='open' WHERE id=?", orderId);
    db.run("UPDATE offers SET status='new' WHERE order_id=? AND status IN('won','lost')", orderId);
  };

  // --- кабинет пары ---
  on('GET', '/couple', 'couple', ctx => {
    const w = wedding(ctx.user), orders = db.all('SELECT id,category,max,note,status FROM orders WHERE wedding_id=? ORDER BY id', w.id);
    for (const o of orders) {
      o.offers = db.all(`SELECT f.id,f.price,f.msg,f.ask,f.stale,f.status,u.name,v.about,v.link,v.capacity,CASE WHEN f.status='won' THEN u.phone END phone
        FROM offers f JOIN users u ON u.id=f.vendor_id JOIN vendors v ON v.user_id=u.id
        WHERE f.order_id=? AND f.status IN('new','won') AND (v.status='ok' OR f.status='won') ORDER BY f.price`, o.id);
      o.waiting = fitVendors({ category: o.category, guests: w.guests }).length;
    }
    const { id, user_id, ...pub } = w;
    return { wedding: { ...pub, budget: JSON.parse(w.budget) }, orders, telegram: tg.on ? (ctx.user.tg_chat ? 'on' : 'off') : 'none',
      guests: db.all('SELECT id,token,name,count,answer,coming FROM guests WHERE wedding_id=? ORDER BY id', w.id) };
  });
  on('PUT', '/wedding', 'couple', (ctx, b) => {
    const old = wedding(ctx.user), w = readWedding(b);
    db.tx(() => {
      db.run(`UPDATE weddings SET ${W.map(k => k + '=?')} WHERE id=?`, ...W.map(k => w[k]), old.id);
      db.run('UPDATE users SET name=? WHERE id=?', `${w.groom} и ${w.bride}`, ctx.user.id);
      if (w.date !== old.date || w.guests !== old.guests || w.approx !== old.approx) {
        const L = db.all(`SELECT f.id,f.vendor_id,f.status,o.category FROM offers f JOIN orders o ON o.id=f.order_id WHERE o.wedding_id=? AND f.status IN('new','won')`, old.id);
        for (const f of L) {
          db.run('UPDATE offers SET stale=1 WHERE id=?', f.id);
          notify(f.vendor_id, `Пара изменила условия: ${f.category}, ${w.approx ? 'дата уточняется' : ru(w.date)}, гостей ${w.guests}. ${f.status === 'won' ? 'Свяжитесь с парой' : 'Подтвердите или измените цену'}`, 'mine');
        }
      }
    });
    return {};
  });
  on('POST', '/orders', 'couple', (ctx, b) => {
    const w = wedding(ctx.user);
    if (w.approx) bad('Сначала укажите точную дату: подрядчики отвечают по свободным дням');
    if (w.date < today()) bad('Дата тоя уже прошла');
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > CATS.length) bad('Отметьте, кто вам нужен');
    const items = b.items.map(i => ({ category: one(i?.category, CATS, 'Категория'), max: money(i.max, 'Потолок цены'), note: str(i.note, 300, 'Пожелание') }));
    db.tx(() => {
      for (const i of items) {
        const o = db.get('SELECT * FROM orders WHERE wedding_id=? AND category=?', w.id, i.category);
        if (o?.status === 'done') continue;
        if (!o) db.run('INSERT INTO orders(wedding_id,category,max,note) VALUES(?,?,?,?)', w.id, i.category, i.max, i.note);
        else db.run("UPDATE orders SET max=?,note=?,status='open' WHERE id=?", i.max, i.note, o.id);
        if (!o || o.status === 'closed') for (const v of fitVendors({ category: i.category, guests: w.guests })) notify(v.user_id, `Новая заявка: ${i.category}, ${ru(w.date)}, гостей ${w.guests}, до ${i.max.toLocaleString('ru-RU')} ₸`, 'feed');
      }
    });
    return {};
  });
  on('POST', '/orders/:id/close', 'couple', (ctx, b, id) => {
    const o = orderFor(ctx, id); if (o.status !== 'open') bad('Сначала отмените выбор подрядчика');
    db.tx(() => { db.run("UPDATE orders SET status='closed' WHERE id=?", o.id);
      for (const f of db.all("SELECT vendor_id FROM offers WHERE order_id=? AND status='new'", o.id)) notify(f.vendor_id, `Пара сняла заявку: ${o.category}`, 'mine'); });
    return {};
  });
  on('POST', '/offers/:id/pick', 'couple', (ctx, b, id) => {
    const f = coupleOffer(ctx, id);
    if (f.ostatus !== 'open' || f.status !== 'new') throw new Err(409, 'Отклик уже изменился. Обновите страницу');
    if (Number(b.price) !== f.price) throw new Err(409, 'Подрядчик изменил цену. Проверьте её ещё раз');
    if (f.stale) throw new Err(409, 'Условия изменились: дождитесь, пока подрядчик подтвердит цену');
    if (db.get('SELECT status FROM vendors WHERE user_id=?', f.vendor_id).status !== 'ok') throw new Err(409, 'Подрядчик сейчас недоступен');
    db.tx(() => {
      const lost = db.all("SELECT vendor_id FROM offers WHERE order_id=? AND status='new' AND id<>?", f.order_id, f.id);
      db.run("UPDATE offers SET status='lost',ask=NULL WHERE order_id=? AND status='new'", f.order_id);
      db.run("UPDATE offers SET status='won' WHERE id=?", f.id);
      db.run("UPDATE orders SET status='done' WHERE id=?", f.order_id);
      const w = wedding(ctx.user);
      if (f.category === 'Тойхана' && !w.venue) db.run('UPDATE weddings SET venue=? WHERE id=?', vendorName(f.vendor_id), w.id);
      notify(f.vendor_id, `Вас выбрали: ${f.category}, ${ru(w.date)}. Контакты пары в кабинете`, 'mine');
      for (const l of lost) notify(l.vendor_id, `Пара выбрала другого: ${f.category}, ${ru(w.date)}`, 'mine');
    });
    return {};
  });
  on('POST', '/offers/:id/unpick', 'couple', (ctx, b, id) => {
    const f = coupleOffer(ctx, id); if (f.status !== 'won') throw new Err(409, 'Этот подрядчик не выбран');
    db.tx(() => { reopen(f.order_id); notify(f.vendor_id, `Пара отменила выбор: ${f.category}`, 'mine'); });
    return {};
  });
  on('POST', '/offers/:id/hide', 'couple', (ctx, b, id) => {
    const f = coupleOffer(ctx, id); if (f.status !== 'new') throw new Err(409, 'Этот отклик нельзя скрыть');
    db.run("UPDATE offers SET status='hidden',ask=NULL WHERE id=?", f.id); return {};
  });
  on('POST', '/offers/:id/ask', 'couple', (ctx, b, id) => {
    const f = coupleOffer(ctx, id), ask = money(b.price, 'Ваша цена');
    if (f.ostatus !== 'open' || f.status !== 'new') throw new Err(409, 'Отклик уже изменился. Обновите страницу');
    if (ask >= f.price) bad('Ваша цена должна быть ниже предложенной');
    db.run('UPDATE offers SET ask=? WHERE id=?', ask, f.id);
    notify(f.vendor_id, `Пара предлагает ${ask.toLocaleString('ru-RU')} ₸ вместо ${f.price.toLocaleString('ru-RU')} ₸: ${f.category}`, 'mine');
    return {};
  });

  // --- гости и приглашение ---
  on('POST', '/guests', 'couple', (ctx, b) => {
    const w = wedding(ctx.user), L = (Array.isArray(b.guests) ? b.guests : []).map(g => ({ name: str(g?.name, 120, 'Имя гостя', true), count: int(g.count ?? 1, 1, 20, 'Сколько человек') }));
    if (!L.length) bad('Впишите хотя бы одного гостя');
    if (db.get('SELECT count(*) n FROM guests WHERE wedding_id=?', w.id).n + L.length > 1500) bad('Слишком большой список');
    db.tx(() => L.forEach(g => db.run('INSERT INTO guests(wedding_id,token,name,count) VALUES(?,?,?,?)', w.id, token(12), g.name, g.count)));
    return {};
  });
  on('POST', '/guests/:id/delete', 'couple', (ctx, b, id) => {
    if (!db.run('DELETE FROM guests WHERE id=? AND wedding_id=?', id, wedding(ctx.user).id).changes) throw new Err(404, 'Гость не найден');
    return {};
  });
  const invited = t => {
    const g = db.get('SELECT * FROM guests WHERE token=?', t), w = g ? db.get('SELECT * FROM weddings WHERE id=?', g.wedding_id) : db.get('SELECT * FROM weddings WHERE token=?', t);
    if (!w) throw new Err(404, 'Приглашение не найдено. Попросите пару прислать ссылку ещё раз');
    return { g, w };
  };
  on('GET', '/invite/:token', 'any', (ctx, b, t) => {
    const { g, w } = invited(t), pick = ['groom', 'bride', 'date', 'approx', 'format', 'time', 'hosts', 'venue', 'address', 'map', 'lang', 'style', 'opening'];
    return { wedding: Object.fromEntries(pick.map(k => [k, w[k]])), guest: g ? { name: g.name, count: g.count, answer: g.answer, coming: g.coming } : null };
  });
  on('POST', '/invite/:token/rsvp', 'any', (ctx, b, t) => {
    if (!rsvpOk(ctx.ip + t)) throw new Err(429, 'Слишком много ответов подряд');
    const { g, w } = invited(t); if (!g) bad('Ответить можно только по личной ссылке');
    const a = one(b.answer, ['yes', 'no'], 'Ответ'), n = a === 'yes' ? int(b.coming ?? g.count, 1, g.count, 'Сколько придёт') : 0;
    db.run("UPDATE guests SET answer=?,coming=?,answered=datetime('now') WHERE id=?", a, n, g.id);
    if (a !== g.answer || n !== g.coming) notify(w.user_id, a === 'yes' ? `${g.name}: придут, ${n} чел.` : `${g.name}: не смогут прийти`, 'guests');
    return {};
  });

  // --- кабинет подрядчика ---
  const PUB = `o.id,o.category,o.max,o.note,o.status,w.date,w.approx,w.guests,w.format,o.created`;
  on('GET', '/vendor', 'vendor', ctx => {
    const v = db.get('SELECT category,about,link,price_from,capacity,status FROM vendors WHERE user_id=?', ctx.user.id);
    const feed = v.status !== 'ok' ? [] : db.all(`SELECT ${PUB} FROM orders o JOIN weddings w ON w.id=o.wedding_id
      WHERE o.category=? AND o.status='open' AND w.approx=0 AND w.date>=? AND (?=0 OR o.category<>'Тойхана' OR w.guests<=?)
      AND NOT EXISTS(SELECT 1 FROM offers f WHERE f.order_id=o.id AND f.vendor_id=? AND f.status<>'withdrawn') ORDER BY o.id DESC LIMIT 100`, v.category, today(), v.capacity, v.capacity, ctx.user.id);
    const mine = db.all(`SELECT f.id oid,f.price,f.msg,f.ask,f.stale,f.status fstatus,${PUB},
      CASE WHEN f.status='won' THEN u.name END couple, CASE WHEN f.status='won' THEN u.phone END phone
      FROM offers f JOIN orders o ON o.id=f.order_id JOIN weddings w ON w.id=o.wedding_id JOIN users u ON u.id=w.user_id
      WHERE f.vendor_id=? AND f.status<>'withdrawn' ORDER BY f.id DESC LIMIT 200`, ctx.user.id);
    // пара скрыла отклик: подрядчику это не показываем как отказ, но и ждать не заставляем
    for (const m of mine) if (m.fstatus === 'hidden') m.fstatus = 'lost';
    const busy = new Set(mine.filter(m => m.fstatus === 'won').map(m => m.date));
    for (const o of feed) o.busy = busy.has(o.date);
    return { name: ctx.user.name, profile: v, feed, mine, telegram: tg.on ? (ctx.user.tg_chat ? 'on' : 'off') : 'none' };
  });
  on('PUT', '/vendor', 'vendor', (ctx, b) => {
    const v = readVendor(b), name = str(b.name, 80, 'Название или имя', true), old = db.get('SELECT * FROM vendors WHERE user_id=?', ctx.user.id);
    // новая категория или имя проверяются заново
    const again = old.status === 'ok' && (v.category !== old.category || name !== ctx.user.name);
    if (v.category !== old.category && db.get(`SELECT 1 FROM offers WHERE vendor_id=? AND status IN('new','won')`, ctx.user.id)) bad('Сначала отзовите отклики в старой категории');
    db.tx(() => { db.run('UPDATE users SET name=? WHERE id=?', name, ctx.user.id);
      db.run('UPDATE vendors SET category=?,about=?,link=?,price_from=?,capacity=?,status=? WHERE user_id=?', v.category, v.about, v.link, v.price_from, v.capacity, again ? 'pending' : old.status, ctx.user.id); });
    return { again };
  });
  on('POST', '/orders/:id/offer', 'vendor', (ctx, b, id) => {
    const v = db.get('SELECT * FROM vendors WHERE user_id=?', ctx.user.id);
    if (v.status !== 'ok') throw new Err(403, 'Профиль ещё на проверке. Откликаться можно после неё');
    const price = money(b.price, 'Цена'), msg = str(b.msg, 400, 'Сообщение');
    const o = db.get('SELECT o.*,w.user_id couple,w.date,w.approx FROM orders o JOIN weddings w ON w.id=o.wedding_id WHERE o.id=?', id);
    if (!o || o.category !== v.category) throw new Err(404, 'Заявка не найдена');
    if (o.status !== 'open' || o.approx || o.date < today()) throw new Err(409, 'Заявка уже закрыта');
    const f = db.get('SELECT * FROM offers WHERE order_id=? AND vendor_id=?', o.id, ctx.user.id);
    if (f && !['new', 'withdrawn'].includes(f.status)) throw new Err(409, 'Этот отклик уже закрыт');
    if (f) db.run("UPDATE offers SET price=?,msg=?,ask=NULL,stale=0,status='new',updated=datetime('now') WHERE id=?", price, msg, f.id);
    else db.run('INSERT INTO offers(order_id,vendor_id,price,msg) VALUES(?,?,?,?)', o.id, ctx.user.id, price, msg);
    notify(o.couple, `${f?.status === 'new' ? 'Новая цена' : 'Отклик'}: ${ctx.user.name}, ${price.toLocaleString('ru-RU')} ₸ (${o.category})`, 'order');
    return {};
  });
  on('POST', '/offers/:id/accept', 'vendor', (ctx, b, id) => {
    const f = vendorOffer(ctx, id);
    if (f.status !== 'new' || f.ostatus !== 'open' || f.ask == null) throw new Err(409, 'Предложение уже неактуально');
    if (Number(b.price) !== f.ask) throw new Err(409, 'Пара изменила цену. Проверьте её ещё раз');
    db.run("UPDATE offers SET price=ask,ask=NULL,stale=0,updated=datetime('now') WHERE id=?", f.id);
    notify(f.couple, `${ctx.user.name} согласен на ${f.ask.toLocaleString('ru-RU')} ₸ (${f.category})`, 'order');
    return {};
  });
  on('POST', '/offers/:id/withdraw', 'vendor', (ctx, b, id) => {
    const f = vendorOffer(ctx, id);
    if (!['new', 'won'].includes(f.status)) throw new Err(409, 'Отклик уже закрыт');
    db.tx(() => { if (f.status === 'won') reopen(f.order_id); db.run("UPDATE offers SET status='withdrawn',ask=NULL WHERE id=?", f.id);
      notify(f.couple, `${ctx.user.name} отозвал отклик (${f.category})${f.status === 'won' ? '. Заявка снова открыта' : ''}`, 'order'); });
    return {};
  });

  // --- администратор ---
  on('POST', '/admin/login', 'any', (ctx, b) => {
    if (!adminPass) throw new Err(503, 'Вход администратора выключен: не задан ADMIN_PASSWORD');
    if (!loginOk('adm' + ctx.ip)) throw new Err(429, 'Слишком много попыток. Подождите 15 минут');
    if (!samePass(String(b.password ?? ''), adminPass)) throw new Err(401, 'Неверный пароль');
    session(ctx, null, 1); return {};
  });
  on('GET', '/admin', 'admin', () => ({
    vendors: db.all(`SELECT u.id,u.name,u.phone,u.created,v.category,v.about,v.link,v.price_from,v.capacity,v.status,(SELECT count(*) FROM offers f WHERE f.vendor_id=u.id) offers,(SELECT count(*) FROM offers f WHERE f.vendor_id=u.id AND f.status='won') won FROM vendors v JOIN users u ON u.id=v.user_id ORDER BY v.status<>'pending',u.id DESC`),
    stats: {
      couples: db.get('SELECT count(*) n FROM weddings').n, orders: db.get('SELECT count(*) n FROM orders').n,
      open: db.get("SELECT count(*) n FROM orders WHERE status='open'").n, silent: db.get("SELECT count(*) n FROM orders o WHERE status='open' AND NOT EXISTS(SELECT 1 FROM offers f WHERE f.order_id=o.id)").n,
      offers: db.get('SELECT count(*) n FROM offers').n, won: db.get("SELECT count(*) n FROM offers WHERE status='won'").n,
    },
  }));
  on('POST', '/admin/vendors/:id', 'admin', (ctx, b, id) => {
    const s = one(b.status, ['ok', 'blocked', 'pending'], 'Статус'), old = db.get('SELECT status FROM vendors WHERE user_id=?', id);
    if (!old) throw new Err(404, 'Подрядчик не найден');
    db.run('UPDATE vendors SET status=? WHERE user_id=?', s, id);
    if (s !== old.status && s !== 'pending') notify(Number(id), s === 'ok' ? 'Профиль проверен. Можно откликаться на заявки' : 'Профиль отключён администратором', 'feed');
    return {};
  });
  on('POST', '/admin/reset', 'admin', async (ctx, b) => {
    const u = db.get('SELECT id FROM users WHERE phone=?', normPhone(b.phone) || ''); if (!u) throw new Err(404, 'Такого номера нет');
    const p = token(8); db.run('UPDATE users SET pass=? WHERE id=?', await hashPass(p), u.id); db.run('DELETE FROM sessions WHERE user_id=?', u.id);
    return { password: p };
  });

  return async (ctx, method, path, body) => {
    let known = false;
    for (const r of R) { const m = r.re.exec(path); if (!m) continue; known = true; if (r.method !== method) continue; r.guard(ctx); return await r.fn(ctx, body, m[1]); }
    throw new Err(known ? 405 : 404, 'Нет такого адреса');
  };
}
