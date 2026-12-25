import { CATS, FORMATS, ITEMS, PER_HEAD, calc, compare, maxFor } from '/budget.js';
import { OPENINGS, openingOf, play } from '/opening.js';
import { art as artOf, designOf } from '/invite.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tg = n => Math.round(n || 0).toLocaleString('ru-RU') + ' ₸';
const day = (iso, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(iso + 'T00:00Z').toLocaleDateString('ru-RU', { ...o, timeZone: 'UTC' });
const tel = p => `+${p[0]} ${p.slice(1, 4)} ${p.slice(4, 7)} ${p.slice(7, 9)} ${p.slice(9)}`;
const main = $('#main');
let me = { user: null, admin: false, unseen: 0 }, tab = '', timer, seq = 0;

async function api(method, path, body) {
  let r; try { r = await fetch('/api' + path, { method, headers: body || method !== 'GET' ? { 'content-type': 'application/json' } : {}, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); }
  catch { throw new Error('Нет связи с сайтом. Проверьте интернет'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Ошибка на сайте'); e.code = r.status; throw e; }
  return d;
}
function toast(t) { const x = $('#toast'); x.textContent = t; x.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => x.hidden = true, 3500); }
// запускает действие кнопки: блокирует её и показывает ошибку рядом или тостом
async function act(btn, fn) {
  const box = btn?.closest('form,.box,dialog')?.querySelector('.err'); if (box) box.textContent = '';
  if (btn) btn.disabled = true;
  try { return await fn(); }
  catch (e) { if (box) { box.textContent = e.message; box.scrollIntoView({ block: 'nearest' }); } else toast(e.message); if (e.code === 401 && location.pathname === '/cabinet') go('/login'); }
  finally { if (btn) btn.disabled = false; }
}
const val = f => Object.fromEntries(new FormData(f));
function dialog(html, onReady) { const d = $('#dlg'); d.innerHTML = html; d.showModal(); $$('[data-x]', d).forEach(b => b.onclick = () => d.close()); onReady?.(d); }
function ask(title, text, yes, fn) { dialog(`<form class="stack" method="dialog"><h2>${h(title)}</h2><p>${h(text)}</p><p class="err"></p><div class="row"><button class="btn" id="yes">${h(yes)}</button><button type="button" class="btn line" data-x>Отмена</button></div></form>`,
  d => $('form', d).onsubmit = e => { e.preventDefault(); act($('#yes'), async () => { await fn(); d.close(); }); }); }

const go = (p, replace) => { history[replace ? 'replaceState' : 'pushState'](null, '', p); route(); scrollTo(0, 0); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="/"]'); if (a && !e.metaKey && !e.ctrlKey && !a.target) { e.preventDefault(); go(a.getAttribute('href')); } });
addEventListener('popstate', () => route());
const ROUTES = { '/': home, '/login': login, '/register': register, '/cabinet': cabinet, '/for-vendors': forVendors, '/privacy': privacy, '/admin': admin };
function route() { document.body.style.overflow = ''; $$('.stage').forEach(x => x.remove()); clearInterval(timer); seq++; const p = location.pathname.replace(/\/$/, '') || '/', i = /^\/i\/([\w-]+)$/.exec(p); head(!!i); i ? invitePage(i[1]) : (ROUTES[p] || notFound)(); }
function head(bare) {
  $('#top').innerHTML = `<div class="bar"><nav class="wrap" aria-label="Главное меню"><a class="logo" href="/">Той Планер</a>${bare ? '' : me.user ? `<a href="/cabinet">Кабинет${me.unseen ? `<span class="dot">${me.unseen}</span>` : ''}</a><button class="txt" id="out">Выйти</button>` : '<a href="/for-vendors">Подрядчикам</a><a href="/login">Войти</a>'}</nav></div>`;
  const o = $('#out'); if (o) o.onclick = () => act(o, async () => { await api('POST', '/logout'); me = { user: null }; go('/'); });
}
const notFound = () => main.innerHTML = '<div class="wrap page stack"><h1>Такой страницы нет</h1><p><a href="/">На главную</a></p></div>';

// --- черновик пары до регистрации ---
const plus = n => { const d = new Date(); d.setMonth(d.getMonth() + n); return d; };
const blank = () => ({ groom: '', bride: '', date: plus(8).toISOString().slice(0, 10), approx: 1, format: 'classic', guests: 200, per_head: PER_HEAD, budget: {}, time: '18:00', lang: 'both', style: 'barqyt', opening: 'yurt' });
const draft = { get() { try { return { ...blank(), ...JSON.parse(localStorage.draft || '{}') }; } catch { return blank(); } }, set(w) { try { localStorage.draft = JSON.stringify(w); } catch { /* приватный режим */ } }, clear() { try { delete localStorage.draft; } catch { /* приватный режим */ } } };
const cmpHtml = w => { const L = compare(w), m = Math.max(...L.map(x => x.total)); return `<div class="cmp">${L.map(x => `<div class="${x.format === w.format ? 'on' : ''}"><span>${FORMATS[x.format].name}, ${x.guests} гостей</span><b>${tg(x.total)}</b><i style="--w:${Math.max(3, x.total / m * 100)}%"></i></div>`).join('')}</div>`; };
const formatSel = v => `<select name="format" id="f-format">${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}"${k === v ? ' selected' : ''}>${f.name}: ${f.sub}</option>`).join('')}</select>`;

const DEMO = { groom: 'Дәулет', bride: 'Аяулым', date: plus(7).toISOString().slice(0, 8) + '14', approx: 0, format: 'single', time: '18:00', hosts: 'Ержан – Күләш', venue: 'Тойхана «Мерей»', address: '', map: '', lang: 'both', style: 'barqyt', opening: 'yurt' };
const PAIRS = [['Айбек', 'Аружан'], ['Нұрлан', 'Мөлдір'], ['Дәулет', 'Аяулым'], ['Әлихан', 'Томирис'], ['Санжар', 'Дана'], ['Ерасыл', 'Гүлсезім'], ['Тимур', 'Әлия'], ['Мәди', 'Іңкәр']];
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// золотая пыль или лепестки поверх страницы
function fly(c, kind, n, color = '#f6d3d3') {
  if (!c || calm()) return; const x = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), R = Math.random; let W, H, last = 0;
  const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * k; c.height = H * k; }; size();
  const P = Array.from({ length: n }, () => ({ x: R() * W, y: R() * H, z: .35 + R() * .65, a: R() * 7, s: R() * 7 })), petal = kind === 'petal';
  requestAnimationFrame(function step(t) { if (!c.isConnected) return; requestAnimationFrame(step); if (t - last < 30 || document.hidden) return; const d = Math.min(60, t - last) / 1000; last = t; if (c.clientWidth !== W || Math.abs(c.clientHeight - H) > 90) size();
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    for (const p of P) { p.a += d * (petal ? 1.1 : .7); p.y += d * (petal ? 46 : -13) * p.z; p.x += Math.sin(p.a + p.s) * d * (petal ? 26 : 9); if (p.y > H + 20) { p.y = -20; p.x = R() * W; } if (p.y < -20) { p.y = H + 10; p.x = R() * W; }
      if (petal) { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(p.z, p.z * (.35 + .65 * Math.abs(Math.sin(p.a * 1.3)))); x.fillStyle = color; x.globalAlpha = .9; x.beginPath(); x.moveTo(0, -11); x.bezierCurveTo(12, -9, 11, 8, 0, 11); x.bezierCurveTo(-11, 8, -12, -9, 0, -11); x.fill(); x.restore(); }
      else { const r = p.z * 5, g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, '#ffedbd'); g.addColorStop(.3, '#f3c566'); g.addColorStop(1, '#f3c56600'); x.globalAlpha = .25 + .6 * Math.abs(Math.sin(p.a + p.s)); x.fillStyle = g; x.fillRect(p.x - r, p.y - r, r * 2, r * 2); x.globalAlpha = 1; } } });
}
function home() {
  const w = draft.get();
  $('#top .bar').classList.add('over');
  main.innerHTML = `<section class="sky"><picture><source media="(min-width:860px)" srcset="/art/herow.webp"><img src="/art/hero.webp" alt=""></picture><canvas id="fx" aria-hidden="true"></canvas><div class="wrap"><h1>Той без беготни</h1><p>Одна заявка, и тойханы, тамада и фотографы Алматы сами назовут цену.</p><div class="row"><a class="btn gold big" href="#calc" id="toCalc">Посчитать</a><a class="btn big glass" href="/for-vendors">Я подрядчик</a></div></div></section>
    <section class="band"><div class="wrap cols"><form class="sheet box" id="calc"><h2>Сколько будет стоить той</h2><label>Формат${formatSel(w.format)}</label>
      <label><span>Гостей: <output id="go">${w.guests}</output></span><input type="range" name="guests" min="10" max="600" step="10" value="${w.guests}"></label>
      <label>Цена зала за гостя, ₸<input name="per_head" type="number" inputmode="numeric" min="1000" step="500" value="${w.per_head}"></label>
      <div><small>Примерный бюджет</small><div class="sum" id="total"></div></div><button class="btn big">Продолжить бесплатно</button><small>Зал, тамада и съёмка взяты из открытых цен Алматы, остальное прикидка. Всё можно заменить своими ценами.</small></form>
      <div class="stack"><h2>Тот же той в другом формате</h2><div id="cmp"></div></div></div></section>
    <section class="band felt"><div class="wrap cols"><div class="stack"><h2>Подрядчики приходят к вам с ценой</h2><p>Вы указываете дату, гостей и потолок цены. Имён и телефона в заявке нет. Сравниваете ответы, предлагаете свою цену и выбираете: контакты откроются только у того, кого вы выбрали.</p><small style="color:#a9c4ba">Так выглядят отклики. Имена и цены для примера.</small></div>
      <div class="bids wait" id="bids"><div class="bid"><h3>Тамада, два языка</h3><span class="price">600 000 ₸</span><p>Помогу организовать беташар</p></div><div class="bid"><h3>Ведущая и диджей</h3><span class="price">480 000 ₸</span><p>Дата свободна</p></div><div class="bid win"><h3>Тамада, два языка</h3><span class="price">500 000 ₸</span><p>Согласен на вашу цену</p></div></div></div></section>
    <section class="band" style="padding-bottom:12px"><div class="wrap stack"><h2>Приглашение, которое хочется открыть</h2><p>Гость нажимает на ссылку, и на его глазах собирается юрта или вышиваются имена. Потом отвечает, придёт ли. Посмотрите, как это увидит гость:</p><div class="chips">${OPENINGS.map((o, i) => `<a class="btn ${i ? 'line' : ''}" href="/i/demo-${o.id}">${o.name}</a>`).join('')}</div></div></section><div class="gal" id="gal" tabindex="0" role="group" aria-label="Дизайны приглашений"></div>
    <section class="band soft"><div class="wrap stack"><h2>Вы тойхана, тамада или фотограф?</h2><p>Получайте заявки на той в Алматы. Отклики сейчас бесплатные.</p><a class="btn" style="justify-self:start" href="/for-vendors">Получать заявки</a></div></section>`;
  fly($('#fx'), 'gold', 46); $('#toCalc').onclick = e => { e.preventDefault(); $('#calc').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); };
  const bids = $('#bids'), io = new IntersectionObserver(es => { if (es[0].isIntersecting) { bids.classList.remove('wait'); io.disconnect(); } }, { threshold: .25 }); io.observe(bids);
  import('/invite.js').then(async I => { for (const [i, s] of I.list.entries()) { const c = await I.render({ ...DEMO, groom: PAIRS[i % 8][0], bride: PAIRS[i % 8][1], style: s.id }, '', .5), g = $('#gal'); if (!g) return; const f = document.createElement('figure'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Приглашение «' + s.name + '»'); f.append(c); f.insertAdjacentHTML('beforeend', `<figcaption>${s.name}</figcaption>`); g.append(f); } }).catch(() => {});
  const f = $('#calc'), upd = () => { const v = val(f); Object.assign(w, { format: v.format, guests: +v.guests, per_head: Math.max(1000, +v.per_head || PER_HEAD) }); $('#go').textContent = w.guests; $('#total').textContent = tg(calc(w).total); $('#cmp').innerHTML = cmpHtml(w); draft.set(w); };
  f.oninput = upd; upd(); f.onsubmit = e => { e.preventDefault(); go(me.user ? '/cabinet' : '/register'); };
}
const phonePass = nw => `<label>Телефон<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 701 123 45 67" required></label><label>Пароль<input name="password" type="password" autocomplete="${nw ? 'new' : 'current'}-password" minlength="8" required>${nw ? '<small>От 8 символов</small>' : ''}</label>`;
function login() {
  if (me.user) return go('/cabinet', true);
  main.innerHTML = `<div class="wrap page"><form class="stack" id="lf" style="max-width:420px"><h1>Вход</h1>${phonePass()}<p class="err"></p><button class="btn">Войти</button><p>Нет кабинета? <a href="/register">Я планирую той</a> или <a href="/for-vendors">я подрядчик</a>.</p><p class="mut">Забыли пароль? Напишите администратору сайта, он выдаст новый.</p></form></div>`;
  $('#lf').onsubmit = e => { e.preventDefault(); act($('.btn', e.target), async () => { await api('POST', '/login', val(e.target)); await whoami(); go('/cabinet'); }); };
}
const AGREE = '<label class="ck"><input type="checkbox" name="agree" required><span>Согласен на обработку данных. <a href="/privacy" target="_blank">Как мы их храним</a></span></label>';
const whoWhen = w => `<div class="two"><label>Имя жениха<input name="groom" value="${h(w.groom)}" maxlength="60" required></label><label>Имя невесты<input name="bride" value="${h(w.bride)}" maxlength="60" required></label></div>
  <div class="two"><label>Дата тоя<input name="date" type="date" value="${h(w.date)}" required></label><label>Гостей<input name="guests" type="number" inputmode="numeric" min="2" max="3000" value="${w.guests}" required></label></div>
  <label class="ck"><input type="checkbox" name="approx"${w.approx ? ' checked' : ''}><span>Дата пока примерная<br><small>Для заявки подрядчикам понадобится точная</small></span></label>`;
const readWho = (f, w) => { const v = val(f); return { ...w, ...v, approx: v.approx ? 1 : 0, guests: +v.guests, per_head: +(v.per_head || w.per_head) }; };
function register() {
  if (me.user) return go('/cabinet', true);
  const w = draft.get();
  main.innerHTML = `<div class="wrap page"><form class="stack" id="rf" style="max-width:560px"><h1>Анкета тоя</h1><p>Бюджет: <b>${tg(calc(w).total)}</b>, ${FORMATS[w.format].name.toLowerCase()}. <a href="/">Изменить</a></p>${whoWhen(w)}${phonePass(1)}${AGREE}<p class="err"></p><button class="btn">Открыть кабинет</button></form></div>`;
  $('#rf').onsubmit = e => { e.preventDefault(); const f = e.target; act($('.btn', f), async () => { const { phone, password, agree, ...rest } = val(f), x = readWho(f, w); delete x.phone; delete x.password; delete x.agree; await api('POST', '/register', { role: 'couple', phone, password, agree: !!agree, wedding: x }); draft.clear(); await whoami(); tab = 'budget'; go('/cabinet'); }); };
}
const vendorFields = (v = {}) => `<label>Категория<select name="category">${CATS.map(c => `<option${c === v.category ? ' selected' : ''}>${c}</option>`).join('')}</select></label><label>Название или имя<input name="name" value="${h(v.name)}" maxlength="80" required></label>
  <div class="two"><label>Цена от, ₸<input name="price_from" type="number" inputmode="numeric" min="0" value="${v.price_from || ''}"></label><label>Вместимость зала<input name="capacity" type="number" inputmode="numeric" min="0" max="5000" value="${v.capacity || ''}"><small>Только для тойханы</small></label></div>
  <label>О себе<textarea name="about" maxlength="600" placeholder="Опыт, языки, что входит в цену">${h(v.about)}</textarea></label><label>Ссылка на работы<input name="link" type="url" value="${h(v.link)}" placeholder="https://instagram.com/…"></label>`;
function forVendors() {
  if (me.user) return go('/cabinet', true);
  main.innerHTML = `<section class="hero vend"><img src="/art/herow.webp" alt=""><div class="wrap"><div><h1>Заявки на той в Алматы без оплаты за отклик</h1><p>Вы видите дату, число гостей и потолок цены. Называете свою. Если пара выбрала вас, открываются её контакты.</p><p>Сейчас отклики бесплатные. Если это изменится, предупредим заранее.</p></div>
    <form class="sheet" id="vf"><h2>Стать подрядчиком</h2>${vendorFields()}${phonePass(1)}${AGREE}<p class="err"></p><button class="btn">Отправить на проверку</button><small>Мы позвоним и проверим профиль, после этого откроются заявки.</small></form></div></section>`;
  $('#top .bar').classList.add('over');
  $('#vf').onsubmit = e => { e.preventDefault(); const v = val(e.target); act($('.btn', e.target), async () => { await api('POST', '/register', { role: 'vendor', phone: v.phone, password: v.password, agree: !!v.agree, name: v.name, vendor: { ...v, price_from: +v.price_from || 0, capacity: +v.capacity || 0 } }); await whoami(); go('/cabinet'); }); };
}

// --- кабинеты ---
function cabinet() { if (!me.user) return go('/login', true); me.user.role === 'couple' ? couple() : vendor(); }
const tabsHtml = (L, cur) => `<div class="tabs" role="tablist">${L.map(([k, t, n]) => `<button role="tab" aria-selected="${k === cur}" data-tab="${k}">${t}${n ? `<span class="dot">${n}</span>` : ''}</button>`).join('')}</div>`;
// обновляем данные раз в 20 секунд, но не стираем то, что человек сейчас вводит
function live(load, draw) { const my = seq; let last = ''; const tick = async force => { let d; try { d = await load(); } catch (e) { if (my !== seq) return; if (e.code === 401) return go('/login', true); if (force) main.innerHTML = `<div class="wrap page"><div class="empty"><b>${h(e.message)}</b><button class="btn" id="again">Повторить</button></div></div>`, $('#again').onclick = () => tick(true); return; }
    const s = JSON.stringify(d); if (my !== seq || (!force && (s === last || main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#dlg').open || main.dataset.dirty))) return; last = s; delete main.dataset.dirty; draw(d); };
  timer = setInterval(() => { if (!document.hidden) { tick(); whoami(true); } }, 20000); return tick; }
const tgBox = s => s === 'none' ? '' : s === 'on' ? '<p class="mut">Уведомления приходят в Telegram.</p>' : '<p class="note">Чтобы не пропустить ответ, <button class="txt" data-tg>подключите уведомления в Telegram</button></p>';
function common(reload) {
  $('[role=tab][aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; delete main.dataset.dirty; reload(true); });
  $$('[data-tg]').forEach(b => b.onclick = () => act(b, async () => { const { link } = await api('POST', '/telegram'); dialog(`<div class="stack"><h2>Telegram</h2><p>Откройте бота и нажмите «Start».</p><a class="btn" target="_blank" rel="noopener" href="${h(link)}">Открыть бота</a><button class="btn line" data-x>Закрыть</button></div>`); }));
}
async function eventsTab(box) { const { events } = await api('GET', '/events'); me.unseen = 0; head(); if (!box.isConnected) return;
  box.innerHTML = events.length ? `<div class="lines">${events.map(e => `<div><span>${e.seen ? '' : '<b>Новое. </b>'}${h(e.text)}</span><small>${new Date(e.created.replace(' ', 'T') + 'Z').toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div>`).join('')}</div>` : '<div class="empty"><b>Пока тихо</b><p>Здесь появятся отклики и ответы.</p></div>'; }
function accountTab(box) {
  box.innerHTML = `<form class="stack" id="pw" style="max-width:420px"><h2>Сменить пароль</h2><label>Старый пароль<input name="old" type="password" autocomplete="current-password" required></label><label>Новый пароль<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><p class="err"></p><button class="btn">Сменить</button></form><p style="margin-top:28px"><button class="txt bad" id="del">Удалить кабинет и все данные</button></p>`;
  $('#pw').onsubmit = e => { e.preventDefault(); act($('.btn', e.target), async () => { await api('POST', '/password', val(e.target)); e.target.reset(); toast('Пароль изменён'); }); };
  $('#del').onclick = () => dialog(`<form class="stack"><h2>Удалить кабинет?</h2><p>Анкета, заявки, гости и отклики удалятся навсегда.</p><label>Пароль<input name="password" type="password" autocomplete="current-password" required></label><p class="err"></p><div class="row"><button class="btn">Удалить</button><button type="button" class="btn line" data-x>Отмена</button></div></form>`,
    d => $('form', d).onsubmit = e => { e.preventDefault(); act($('.btn', d), async () => { await api('POST', '/delete-account', val(e.target)); d.close(); me = { user: null }; go('/'); toast('Кабинет удалён'); }); });
}

const left = d => Math.ceil((new Date(d + 'T00:00+05:00') - Date.now()) / 864e5), plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
function couple() {
  if (!['budget', 'order', 'invite', 'guests', 'events', 'account'].includes(tab)) tab = 'budget';
  const load = live(() => api('GET', '/couple'), d => {
    const w = d.wedding, won = {}, fresh = d.orders.reduce((a, o) => a + (o.status === 'open' ? o.offers.length : 0), 0);
    for (const o of d.orders) { const f = o.offers.find(x => x.status === 'won'); if (f) won[o.category] = f.price; }
    const save = (patch, btn, msg = 'Сохранено') => act(btn, async () => { await api('PUT', '/wedding', { ...w, ...patch }); delete main.dataset.dirty; toast(msg); await whoami(true); await load(true); });
    main.innerHTML = `<div class="cover"><img src="${artOf(w.style)}" alt=""><div class="wrap"><div><h1>${h(w.groom)} и ${h(w.bride)}</h1><p>${w.approx ? day(w.date, { month: 'long', year: 'numeric' }) + ', дата примерная' : day(w.date)} · Алматы · ${w.guests} гостей</p></div>${left(w.date) > 0 ? `<div class="days"><b>${left(w.date)}</b>${plural(left(w.date), 'день', 'дня', 'дней')} до тоя</div>` : ''}</div></div><div class="wrap">${tabsHtml([['budget', 'Бюджет'], ['order', 'Заявка', fresh], ['invite', 'Приглашение'], ['guests', 'Гости'], ['events', 'События', me.unseen], ['account', 'Кабинет']], tab)}<div id="t"></div></div>`;
    const t = $('#t'); ({ budget, order, invite, guests, events: () => eventsTab(t).catch(e => toast(e.message)), account: () => accountTab(t) })[tab](); common(load);

    function budget() {
      const c = calc(w, won);
      t.innerHTML = `<div class="cols"><section class="stack"><div><small>Весь бюджет</small><div class="sum" id="bs">${tg(c.total)}</div></div><form id="bf" class="stack"><div class="lines">${c.rows.map(r => `<div><label for="b-${r.k}"><span>${h(r.name)}</span><small>${r.fixed === 'won' ? 'цена выбранного подрядчика' : r.hint ? h(r.hint) : r.est ? 'прикидка, впишите свою' : 'ваша сумма'}</small></label>${r.fixed ? `<b data-r="${r.k}">${tg(r.sum)}</b>` : `<input id="b-${r.k}" name="${r.k}" type="number" inputmode="numeric" min="0" step="1000" value="${r.sum}">`}</div>`).join('')}</div><p class="err"></p><button class="btn">Сохранить суммы</button></form></section>
        <section class="stack"><form class="box" id="wf"><h2>Анкета</h2>${whoWhen(w)}<label>Формат${formatSel(w.format)}</label><label>Цена зала за гостя, ₸<input name="per_head" type="number" inputmode="numeric" min="1000" step="500" value="${w.per_head}"></label><p class="err"></p><button class="btn line">Пересчитать</button></form><h2>Другие форматы</h2>${cmpHtml(w)}</section></div>`;
      const read = () => { const v = val($('#bf')), o = { ...w.budget }; for (const r of c.rows) if (!r.fixed && +v[r.k] !== r.sum) o[r.k] = Math.max(0, Math.round(+v[r.k] || 0)); return o; };
      $('#bf').oninput = () => { main.dataset.dirty = 1; const n = calc({ ...w, budget: read() }, won); $('#bs').textContent = tg(n.total); $$('[data-r]').forEach(b => b.textContent = tg(n.rows.find(r => r.k === b.dataset.r).sum)); };
      $('#bf').onsubmit = e => { e.preventDefault(); save({ budget: read() }, $('.btn', e.target)); };
      $('#wf').oninput = () => main.dataset.dirty = 1;
      $('#wf').onsubmit = e => { e.preventDefault(); const x = readWho(e.target, w), b = $('.btn', e.target), n = d.orders.reduce((a, o) => a + o.offers.length, 0);
        if (n && (x.date !== w.date || x.guests !== w.guests || x.approx !== w.approx)) ask('Изменить условия?', 'Подрядчики, которые уже ответили, получат уведомление и должны будут подтвердить цену.', 'Изменить', async () => { await api('PUT', '/wedding', x); delete main.dataset.dirty; await load(true); }); else save(x, b); };
    }
    function order() {
      if (w.approx) { t.innerHTML = '<div class="empty"><b>Сначала нужна точная дата</b><p>Подрядчики отвечают по свободным дням.</p><button class="btn" data-tab="budget">Указать дату в анкете</button></div>'; return; }
      const free = CATS.filter(c => !d.orders.some(o => o.category === c && o.status !== 'closed'));
      t.innerHTML = `${tgBox(d.telegram)}<div class="stack">${d.orders.filter(o => o.status !== 'closed').map(o => `<section class="stack" data-order="${o.id}"><div class="head" style="margin-top:14px"><h2>${o.category}</h2><span class="mut">до ${tg(o.max)}</span></div>
        ${o.offers.map(f => { const df = f.price - o.max; return `<article class="box${f.status === 'won' ? ' on' : ''}"><div class="head"><h3>${h(f.name)}</h3><span class="price">${tg(f.price)}</span></div>${f.about ? `<p class="mut">${h(f.about)}</p>` : ''}${f.msg ? `<p>«${h(f.msg)}»</p>` : ''}
          <div class="row"><span class="tag${df > 0 ? ' w' : ''}">${df > 0 ? 'дороже на ' + tg(df) : 'в вашем бюджете'}</span>${f.capacity && o.category === 'Тойхана' ? `<span class="tag">до ${f.capacity} гостей</span>` : ''}${f.stale ? '<span class="tag w">ждём подтверждения новых условий</span>' : ''}${f.ask ? `<span class="tag">ваше предложение: ${tg(f.ask)}</span>` : ''}${f.link ? `<a href="${h(f.link)}" target="_blank" rel="noopener noreferrer">Работы</a>` : ''}</div>
          ${f.status === 'won' ? `<p><b>Выбран.</b> Телефон: <a href="tel:+${f.phone}">${tel(f.phone)}</a>, <a href="https://wa.me/${f.phone}" target="_blank" rel="noopener">WhatsApp</a></p><button class="txt bad" data-unpick="${f.id}">Отменить выбор</button>` : `<div class="row"><button class="btn" data-pick="${f.id}"${f.stale ? ' disabled' : ''}>Выбрать</button><button class="btn line" data-ask="${f.id}">Предложить свою цену</button><button class="txt" data-hide="${f.id}">Скрыть</button></div>`}<p class="err"></p></article>`; }).join('') || `<div class="empty"><b>Ждём отклики</b><p>${o.waiting ? `Заявку видят подрядчики: ${o.waiting}. Обычно стоит подождать день.` : 'Подходящих подрядчиков в этой категории пока нет. Мы их набираем, заявка останется открытой.'}</p></div>`}
        ${o.status === 'open' ? `<button class="txt bad" data-close="${o.id}">Снять заявку</button>` : ''}</section>`).join('')}
        ${free.length ? `<form class="box" id="of"><h2>${d.orders.length ? 'Добавить в заявку' : 'Кто вам нужен'}</h2><p class="mut">Подрядчики увидят дату, число гостей, формат и потолок цены. Имена и телефон увидит только тот, кого вы выберете.</p>${free.map((c, i) => `<div class="two"><label class="ck"><input type="checkbox" name="c${i}" value="${c}" checked><span>${c}</span></label><label>Готовы заплатить до, ₸<input name="m${i}" type="number" inputmode="numeric" min="1000" step="1000" value="${maxFor(c, w)}"></label></div>`).join('')}<label>Пожелания<textarea name="note" maxlength="300" placeholder="Например: ведение на казахском, нужна сцена"></textarea><small>Не пишите здесь телефон: заявку видят все подрядчики категории</small></label><p class="err"></p><button class="btn">Разместить заявку</button></form>` : ''}</div>`;
      const F = id => d.orders.flatMap(o => o.offers.map(f => ({ ...f, o }))).find(f => f.id === +id), done = async m => { toast(m); await load(true); };
      $$('[data-pick]').forEach(b => b.onclick = () => { const f = F(b.dataset.pick); ask(`Выбрать: ${f.name}?`, `${f.o.category}, ${tg(f.price)}. Вы обменяетесь телефонами, остальные получат отказ. Договор и аванс оформляете напрямую с подрядчиком.`, 'Выбрать', async () => { await api('POST', `/offers/${f.id}/pick`, { price: f.price }); await done('Подрядчик выбран'); }); });
      $$('[data-unpick]').forEach(b => b.onclick = () => ask('Отменить выбор?', 'Заявка снова откроется, подрядчик получит уведомление. Про аванс договаривайтесь с ним напрямую.', 'Отменить выбор', async () => { await api('POST', `/offers/${b.dataset.unpick}/unpick`); await done('Выбор отменён'); }));
      $$('[data-hide]').forEach(b => b.onclick = () => act(b, async () => { await api('POST', `/offers/${b.dataset.hide}/hide`); await done('Отклик скрыт'); }));
      $$('[data-close]').forEach(b => b.onclick = () => ask('Снять заявку?', 'Подрядчики перестанут её видеть.', 'Снять', async () => { await api('POST', `/orders/${b.dataset.close}/close`); await done('Заявка снята'); }));
      $$('[data-ask]').forEach(b => b.onclick = () => { const f = F(b.dataset.ask); dialog(`<form class="stack"><h2>Ваша цена</h2><p>${h(f.name)} просит ${tg(f.price)}</p><label>Предложить, ₸<input name="price" type="number" inputmode="numeric" min="1000" step="1000" value="${f.ask || Math.round(f.price * .9 / 1000) * 1000}" required></label><p class="err"></p><div class="row"><button class="btn">Отправить</button><button type="button" class="btn line" data-x>Отмена</button></div></form>`,
        x => $('form', x).onsubmit = e => { e.preventDefault(); act($('.btn', x), async () => { await api('POST', `/offers/${f.id}/ask`, { price: +val(e.target).price }); x.close(); await done('Предложение отправлено'); }); }); });
      const of = $('#of'); if (of) { of.oninput = () => main.dataset.dirty = 1; of.onsubmit = e => { e.preventDefault(); const v = val(of); act($('.btn', of), async () => { await api('POST', '/orders', { items: free.flatMap((c, i) => v['c' + i] ? [{ category: c, max: +v['m' + i], note: v.note }] : []) }); await done('Заявка размещена'); }); }; }
    }
    async function invite() {
      t.innerHTML = `<div class="cols"><section class="stack"><h2>Дизайн</h2><div class="thumbs" id="th"></div><form class="stack" id="if"><div class="two"><label>Начало<input name="time" type="time" value="${h(w.time)}"></label><label>Язык<select name="lang">${[['both', 'Казахский и русский'], ['kk', 'Казахский'], ['ru', 'Русский']].map(([k, n]) => `<option value="${k}"${k === w.lang ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div><label>Кто приглашает<input name="hosts" value="${h(w.hosts)}" maxlength="120" placeholder="Например, Ержан – Күләш"></label><label>Тойхана<input name="venue" value="${h(w.venue)}" maxlength="120"></label><label>Адрес<input name="address" value="${h(w.address)}" maxlength="200"></label><label>Ссылка 2GIS<input name="map" type="url" value="${h(w.map)}" placeholder="https://2gis.kz/…"></label><label>Как открывается<select name="opening">${OPENINGS.map(o => `<option value="${o.id}"${o.id === openingOf(w.opening).id ? ' selected' : ''}>${o.name}</option>`).join('')}</select></label><p class="err"></p><div class="row"><button class="btn">Сохранить</button><button type="button" class="btn line" id="po">Посмотреть открытие</button></div></form></section><section class="stack"><img class="card" id="pv" alt="Предпросмотр приглашения"><p class="mut">Личные ссылки для гостей на вкладке «Гости».</p><a href="/i/${w.token}" target="_blank">Открыть общее приглашение</a></section></div>`;
      const I = await import('/invite.js'), cur = { ...w }, show = async () => { const c = await I.render(cur), p = $('#pv'); if (p) p.src = c.toDataURL('image/jpeg', .88); };
      const f = $('#if'); if (!f) return; f.oninput = () => { main.dataset.dirty = 1; Object.assign(cur, val(f)); clearTimeout(f.t); f.t = setTimeout(show, 250); };
      f.onsubmit = e => { e.preventDefault(); save({ ...val(f), style: cur.style }, $('.btn', f)); };
      $('#po').onclick = async () => play(cur.opening, cur, (await I.render(cur)).toDataURL('image/jpeg', .9));
      show(); for (const s of I.list) { const b = document.createElement('button'); b.type = 'button'; b.title = s.name; b.setAttribute('aria-label', 'Дизайн ' + s.name); b.setAttribute('aria-pressed', s.id === I.designOf(cur.style).id); b.append(await I.render({ ...cur, style: s.id }, '', .33)); b.onclick = () => { main.dataset.dirty = 1; cur.style = s.id; $$('#th button').forEach(x => x.setAttribute('aria-pressed', x === b)); show(); }; const th = $('#th'); if (!th) return; th.append(b); }
    }
    function guests() {
      const G = d.guests, yes = G.filter(g => g.answer === 'yes').reduce((a, g) => a + g.coming, 0), all = G.reduce((a, g) => a + g.count, 0), no = G.filter(g => g.answer === 'no').length, wait = G.filter(g => !g.answer).length;
      t.innerHTML = `<div class="cols"><section class="stack">${G.length ? `<p><b>Придут: ${yes}</b> из ${all}. Ждём ответа: ${wait}. Не смогут: ${no}.</p><div class="lines">${G.map(g => `<div><span><b style="white-space:normal">${h(g.name)}</b><br><small>${g.answer === 'yes' ? `придут, ${g.coming} чел.` : g.answer === 'no' ? 'не смогут' : `ждём ответа, приглашено ${g.count}`}</small></span><span class="row"><button class="btn" data-send="${g.id}">Пригласить</button><button class="txt bad" data-gd="${g.id}" aria-label="Удалить: ${h(g.name)}">Удалить</button></span></div>`).join('')}</div>` : '<div class="empty"><b>Добавьте первых гостей</b><p>У каждого будет своя ссылка с приглашением и кнопками ответа.</p></div>'}</section>
        <form class="box" id="gf"><h2>Добавить</h2><label>Одна строка, одно приглашение<textarea name="list" placeholder="Болат аға мен Гүлмира жеңгей, 4&#10;Сәуле апай" required></textarea><small>Число после запятой: сколько человек приглашаете</small></label><p class="err"></p><button class="btn">Добавить гостей</button></form></div>`;
      $('#gf').oninput = () => main.dataset.dirty = 1;
      $('#gf').onsubmit = e => { e.preventDefault(); act($('.btn', e.target), async () => { const L = val(e.target).list.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const m = /^(.*?)[,;]\s*(\d{1,2})$/.exec(s); return m ? { name: m[1].trim(), count: +m[2] } : { name: s, count: 1 }; }); await api('POST', '/guests', { guests: L }); delete main.dataset.dirty; toast('Гости добавлены'); await load(true); }); };
      $$('[data-gd]').forEach(b => b.onclick = () => { const g = G.find(x => x.id === +b.dataset.gd); ask('Удалить гостя?', `${g.name}. Ссылка перестанет работать.`, 'Удалить', async () => { await api('POST', `/guests/${g.id}/delete`); await load(true); }); });
      $$('[data-send]').forEach(b => b.onclick = () => act(b, () => sendGuest(w, G.find(x => x.id === +b.dataset.send))));
    }
  });
  load(true);
}
// картинка и текст с личной ссылкой: на телефоне открывается «Поделиться», на компьютере скачивание и WhatsApp
async function sendGuest(w, g) {
  const I = await import('/invite.js'), link = `${location.origin}/i/${g.token}`, text = I.message(w, g.name, link), c = await I.render(w, g.name), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), file = new File([blob], 'priglashenie.jpg', { type: 'image/jpeg' }), url = URL.createObjectURL(blob);
  const can = !!navigator.canShare?.({ files: [file] });
  dialog(`<div class="stack"><h2>${h(g.name)}</h2><img class="card" style="max-width:220px" src="${url}" alt="Приглашение">${can ? '<button class="btn" id="sh">Отправить картинку и ссылку</button>' : `<a class="btn" download="priglashenie.jpg" href="${url}">Скачать картинку</a>`}<a class="btn line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">Только текст в WhatsApp</a><button class="txt" id="cp">Скопировать ссылку гостя</button><p class="err"></p><button class="btn line" data-x>Закрыть</button></div>`, d => {
    d.addEventListener('close', () => URL.revokeObjectURL(url), { once: true });
    const s = $('#sh'); if (s) s.onclick = () => navigator.share({ files: [file], text }).catch(e => { if (e.name !== 'AbortError') toast('Не получилось поделиться. Отправьте текст в WhatsApp'); });
    $('#cp').onclick = () => navigator.clipboard.writeText(link).then(() => toast('Ссылка скопирована'), () => toast(link)); });
}

function vendor() {
  if (!['feed', 'mine', 'events', 'profile', 'account'].includes(tab)) tab = 'feed';
  const load = live(() => api('GET', '/vendor'), d => {
    const p = d.profile, asks = d.mine.filter(m => m.fstatus === 'new' && (m.ask || m.stale)).length, done = async m => { toast(m); delete main.dataset.dirty; await load(true); };
    main.innerHTML = `<div class="wrap page"><h1>${h(d.name)}</h1><p class="mut" style="margin-top:8px">${p.category} · Алматы</p>${p.status === 'pending' ? '<p class="note" style="margin-top:14px"><b>Профиль на проверке.</b> Мы позвоним по вашему номеру. После проверки откроются заявки.</p>' : p.status === 'blocked' ? '<p class="note" style="margin-top:14px"><b>Профиль отключён.</b> Напишите администратору сайта.</p>' : ''}${tabsHtml([['feed', 'Заявки', d.feed.length], ['mine', 'Мои отклики', asks], ['events', 'События', me.unseen], ['profile', 'Профиль'], ['account', 'Кабинет']], tab)}<div id="t"></div></div>`;
    const t = $('#t'), info = o => `<div class="head"><h3>${day(o.date)}</h3><span class="mut">до ${tg(o.max)}</span></div><p>${o.guests} гостей · ${FORMATS[o.format].name}</p>${o.note ? `<p>«${h(o.note)}»</p>` : ''}`;
    const offerForm = (o, price, msg = '') => `<form class="stack" data-offer="${o.id}"><div class="two"><label>Ваша цена, ₸<input name="price" type="number" inputmode="numeric" min="1000" step="1000" value="${price}" required></label><label>Сообщение<input name="msg" maxlength="400" value="${h(msg)}" placeholder="Что входит в цену"></label></div><p class="err"></p><button class="btn">${msg || price !== o.max ? 'Отправить цену' : 'Откликнуться'}</button></form>`;
    ({ feed() { t.innerHTML = tgBox(d.telegram) + `<div class="stack">${d.feed.map(o => `<article class="box">${info(o)}${o.busy ? '<span class="tag w">на эту дату вас уже выбрала другая пара</span>' : ''}${offerForm(o, o.max)}</article>`).join('') || `<div class="empty"><b>${p.status === 'ok' ? 'Новых заявок нет' : 'Заявки откроются после проверки'}</b><p>${p.status === 'ok' ? 'Как только пара разместит заявку, она появится здесь.' : 'Пока дополните профиль: его видят пары.'}</p></div>`}</div>`; },
      mine() { const S = { new: 'ждём пару', won: 'вас выбрали', lost: 'выбрали другого' };
        t.innerHTML = `<div class="stack">${d.mine.map(o => { const st = o.fstatus === 'new' && o.status === 'closed' ? 'заявка снята' : S[o.fstatus], open = o.fstatus === 'new' && o.status === 'open'; return `<article class="box${o.fstatus === 'won' ? ' on' : ''}">${info(o)}<div class="row"><span class="price">${tg(o.price)}</span><span class="tag">${st}</span>${o.stale ? '<span class="tag w">пара изменила условия</span>' : ''}</div>
          ${o.fstatus === 'won' ? `<p><b>${h(o.couple)}</b>: <a href="tel:+${o.phone}">${tel(o.phone)}</a>, <a href="https://wa.me/${o.phone}" target="_blank" rel="noopener">WhatsApp</a></p>` : ''}
          ${open && o.ask ? `<div class="note row"><span>Пара предлагает <b>${tg(o.ask)}</b></span><button class="btn" data-acc="${o.oid}" data-p="${o.ask}">Согласиться</button></div>` : ''}${open ? `<details${o.stale ? ' open' : ''}><summary class="txt">${o.stale ? 'Подтвердите цену' : 'Изменить цену'}</summary>${offerForm(o, o.price, o.msg)}</details>` : ''}${open || o.fstatus === 'won' ? `<button class="txt bad" data-wd="${o.oid}">Отозвать отклик</button>` : ''}<p class="err"></p></article>`; }).join('') || '<div class="empty"><b>Вы ещё не откликались</b><p>Назовите цену в одной из заявок.</p></div>'}</div>`; },
      events() { eventsTab(t).catch(e => toast(e.message)); }, account() { accountTab(t); },
      profile() { t.innerHTML = `<form class="stack" id="pf" style="max-width:560px"><p class="mut">Профиль видят пары рядом с вашей ценой. Телефон видит только та пара, которая вас выбрала. После смены имени или категории профиль проверим ещё раз.</p>${vendorFields({ ...p, name: d.name })}<p class="err"></p><button class="btn">Сохранить</button></form>`;
        $('#pf').oninput = () => main.dataset.dirty = 1; $('#pf').onsubmit = e => { e.preventDefault(); const v = val(e.target); act($('.btn', e.target), async () => { const r = await api('PUT', '/vendor', { ...v, price_from: +v.price_from || 0, capacity: +v.capacity || 0 }); await done(r.again ? 'Сохранено, профиль на проверке' : 'Сохранено'); }); }; } })[tab]();
    $$('[data-offer]').forEach(f => { f.oninput = () => main.dataset.dirty = 1; f.onsubmit = e => { e.preventDefault(); act($('.btn', f), async () => { const v = val(f); await api('POST', `/orders/${f.dataset.offer}/offer`, { price: +v.price, msg: v.msg }); await done('Цена отправлена паре'); }); }; });
    $$('[data-acc]').forEach(b => b.onclick = () => act(b, async () => { await api('POST', `/offers/${b.dataset.acc}/accept`, { price: +b.dataset.p }); await done('Вы согласились. Ждём выбор пары'); }));
    $$('[data-wd]').forEach(b => b.onclick = () => ask('Отозвать отклик?', 'Пара получит уведомление.', 'Отозвать', async () => { await api('POST', `/offers/${b.dataset.wd}/withdraw`); await done('Отклик отозван'); }));
    common(load);
  });
  load(true);
}

async function invitePage(token) {
  const my = seq; main.innerHTML = '<div class="wrap page"><p>Открываем приглашение…</p></div>';
  const demo = /^demo(-\w+)?$/.test(token);
  let d; try { d = demo ? { wedding: { ...DEMO, opening: token.slice(5) }, guest: { name: 'Болат аға', count: 2 } } : await api('GET', '/invite/' + token); } catch (e) { if (my === seq) main.innerHTML = `<div class="wrap page"><div class="empty"><b>${h(e.message)}</b></div></div>`; return; }
  const I = await import('/invite.js'), { wedding: w, guest: g } = d, D = designOf(w.style), map = I.mapUrl(w), n = left(w.date); let c; try { c = await I.render(w, g?.name); } catch (e) { if (my === seq) main.innerHTML = `<div class="wrap page"><div class="empty"><b>${h(e.message)}</b></div></div>`; return; } if (my !== seq) return;
  const src = c.toDataURL('image/jpeg', .92); document.title = `${w.groom} и ${w.bride}: приглашение на той`; $('#top').innerHTML = '';
  main.innerHTML = `<div class="ground"><img src="${artOf(w.style, 1)}" alt=""><div class="inv"><img class="card" src="${src}" alt="${h(I.texts(w, g?.name).txt)}">${!w.approx && n > 0 ? `<div class="box"><div class="count"><div><b>${n}</b>күн қалды</div><div><b>${h(w.time)}</b>басталуы</div></div></div>` : ''}${g ? '<div class="box" id="rs"></div>' : ''}${map ? `<a class="btn gold big" target="_blank" rel="noopener" href="${h(map)}">Карта · 2GIS</a>` : ''}${demo ? '<a class="btn big" href="/register">Сделать своё приглашение</a>' : ''}</div></div><canvas class="fx" aria-hidden="true"></canvas>`;
  const inv = $('.ground'); inv.inert = true;
  play(w.opening, w, src, g?.name).then(() => { if (my !== seq) return; inv.inert = false; fly($('.fx'), D.fx, D.fx === 'gold' ? 50 : 24, D.petal); });
  if (g) rsvp();
  function rsvp(edit) { const b = $('#rs'); if (g.answer && !edit) { b.innerHTML = `<b>${g.answer === 'yes' ? `Рахмет! Ждём вас, ${g.coming} чел.` : 'Рахмет за ответ. Жаль, что не получится'}</b><button class="txt" id="ed" style="justify-self:center">Изменить ответ</button>`; $('#ed').onclick = () => rsvp(true); return; }
    b.innerHTML = `<h2>Келесіз бе? Придёте?</h2>${g.count > 1 ? `<label>Сколько человек<select id="n">${Array.from({ length: g.count }, (_, i) => `<option${i + 1 === (g.coming || g.count) ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>` : ''}<p class="err"></p><div class="row" style="justify-content:center"><button class="btn" data-a="yes">Келеміз · Придём</button><button class="btn line" data-a="no">Келе алмаймыз · Не сможем</button></div>`;
    $$('[data-a]', b).forEach(x => x.onclick = () => act(x, async () => { const coming = +($('#n')?.value || 1); if (!demo) await api('POST', `/invite/${token}/rsvp`, { answer: x.dataset.a, coming }); g.answer = x.dataset.a; g.coming = x.dataset.a === 'yes' ? coming : 0; rsvp(); })); }
}

async function admin() {
  if (!me.admin) { main.innerHTML = `<div class="wrap page"><form class="stack" id="af" style="max-width:420px"><h1>Администратор</h1><label>Пароль<input name="password" type="password" autocomplete="current-password" required></label><p class="err"></p><button class="btn">Войти</button></form></div>`; $('#af').onsubmit = e => { e.preventDefault(); act($('.btn', e.target), async () => { await api('POST', '/admin/login', val(e.target)); await whoami(); route(); }); }; return; }
  const my = seq; let d; try { d = await api('GET', '/admin'); } catch (e) { return toast(e.message); } if (my !== seq) return; const s = d.stats, N = { pending: 'на проверке', ok: 'работает', blocked: 'отключён' };
  main.innerHTML = `<div class="wrap page stack"><h1>Администратор</h1><p>Пар: <b>${s.couples}</b>. Заявок: <b>${s.orders}</b>, открыто ${s.open}, <b>без единого отклика ${s.silent}</b>. Откликов: <b>${s.offers}</b>, выбрано ${s.won}.</p><h2>Подрядчики</h2>${d.vendors.map(v => `<article class="box"><div class="head"><h3>${h(v.name)}</h3><span class="tag${v.status === 'ok' ? '' : ' w'}">${N[v.status]}</span></div><p>${v.category} · <a href="tel:+${v.phone}">${tel(v.phone)}</a>${v.price_from ? ` · от ${tg(v.price_from)}` : ''}${v.capacity ? ` · до ${v.capacity} гостей` : ''} · откликов ${v.offers}, выбрали ${v.won}</p>${v.about ? `<p>${h(v.about)}</p>` : ''}${v.link ? `<p><a href="${h(v.link)}" target="_blank" rel="noopener noreferrer">${h(v.link)}</a></p>` : ''}<div class="row">${v.status !== 'ok' ? `<button class="btn" data-v="${v.id}" data-s="ok">Проверен, включить</button>` : ''}${v.status !== 'blocked' ? `<button class="btn line" data-v="${v.id}" data-s="blocked">Отключить</button>` : ''}</div></article>`).join('') || '<div class="empty"><b>Подрядчиков пока нет</b></div>'}
    <form class="box" id="rp"><h2>Новый пароль для пользователя</h2><p class="mut">Сначала убедитесь по телефону, что номер принадлежит этому человеку.</p><label>Телефон<input name="phone" type="tel" required></label><p class="err"></p><button class="btn line">Выдать пароль</button></form><button class="txt" id="ao">Выйти</button></div>`;
  $$('[data-v]').forEach(b => b.onclick = () => act(b, async () => { await api('POST', '/admin/vendors/' + b.dataset.v, { status: b.dataset.s }); route(); }));
  $('#rp').onsubmit = e => { e.preventDefault(); act($('.btn', e.target), async () => { const { password } = await api('POST', '/admin/reset', val(e.target)); dialog(`<div class="stack"><h2>Временный пароль</h2><p class="sum" style="font-size:24px">${h(password)}</p><p>Передайте его и попросите сменить в кабинете. Больше он не покажется.</p><button class="btn" data-x>Закрыть</button></div>`); }); };
  $('#ao').onclick = () => act(null, async () => { await api('POST', '/logout'); await whoami(); go('/'); });
}
function privacy() {
  main.innerHTML = `<div class="wrap page stack"><h1>Как мы храним данные</h1><h2>Что собираем</h2><p>От пары: имена, телефон, дату, число гостей, бюджет, список гостей и их ответы. От подрядчика: имя или название, телефон, описание и цены.</p><h2>Кто что видит</h2><p>Подрядчики видят дату, число гостей, формат, потолок цены и пожелания. Имена и телефон пары видит только выбранный подрядчик. Список гостей не видит никто, кроме пары. По личной ссылке гость видит приглашение и свой ответ.</p><h2>Как удалить</h2><p>Кабинет → «Удалить кабинет и все данные». Запись удаляется сразу, из резервных копий исчезает по мере их замены.</p><h2>Файлы cookie</h2><p>Один файл, который помнит вход. Рекламы и счётчиков нет. Шрифты загружаются с серверов Google.</p><p id="op2" class="mut"></p></div>`;
  api('GET', '/site').then(s => { const o = $('#op2'); if (o) o.textContent = s.operator ? `Владелец сайта: ${s.operator}` : ''; }).catch(() => {});
}
async function whoami(quiet) { try { const m = await api('GET', '/me'), ch = m.unseen !== me.unseen || m.user?.name !== me.user?.name; me = m; if (quiet && ch) head(); } catch (e) { if (!quiet) toast(e.message); } }
api('GET', '/site').then(s => $('#oper').textContent = s.operator || '').catch(() => {});
whoami().then(route);
