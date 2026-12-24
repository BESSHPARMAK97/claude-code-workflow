// Как открывается приглашение: показ идёт поверх страницы и всегда заканчивается, даже если что-то не загрузилось.
import { designOf, art } from '/invite.js';
export const OPENINGS = [
  { id: 'yurt', name: 'Юрта собирается' }, { id: 'sew', name: 'Имена вышиваются' }, { id: 'envelope', name: 'Конверт с печатью' },
  { id: 'aqqu', name: 'Два аққу' }, { id: 'stars', name: 'Имена из звёзд' }, { id: 'shashu', name: 'Шашу' },
];
export const openingOf = id => OPENINGS.find(o => o.id === id) || OPENINGS[0];
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, out = x => 1 - (1 - clamp(x)) ** 3;
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

function canvas(st) {
  const c = el('canvas', 'cv'); st.prepend(c); const k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * k; c.height = H * k;
  const x = c.getContext('2d'); x.scale(k, k); return { c, x, W, H, k };
}
// f(секунды) рисует кадр; закончили через dur секунд или когда нажали «Пропустить»
const run = (st, dur, f) => new Promise((ok, no) => { let t0; requestAnimationFrame(function step(t) { if (st.over) return ok(); t0 ??= t; const s = (t - t0) / 1000; try { f(Math.min(s, dur)); } catch (e) { return no(e); } s < dur ? requestAnimationFrame(step) : ok(); }); });
const fontOf = (d, s) => `${d.st || '400'} ${s}px ${d.f}, serif`;
function nameMask(d, name, w, max) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let s = max; x.font = fontOf(d, s); const m = x.measureText(name).width; if (m > w) s *= w / m;
  c.width = Math.ceil(w) + 24; c.height = Math.ceil(s * 1.5); x.font = fontOf(d, s); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(name, c.width / 2, s * 1.08);
  const D = x.getImageData(0, 0, c.width, c.height).data; return { w: c.width, h: c.height, s, on: (a, b) => a >= 0 && b >= 0 && a < c.width && b < c.height && D[((b | 0) * c.width + (a | 0)) * 4 + 3] > 110 };
}

// ——— вышивка: гладь по форме букв, нить за иглой ———
const HORNS = ['..###...###..', '.#...#.#...#.', '#..#..#..#..#', '#.#.#.#.#.#.#', '#...#.#.#...#', '.###..#..###.', '......#......', '.....###.....'];
async function sew(st, w) {
  const d = designOf(w.style), { x, W, H, k, c } = canvas(st), dark = lum(d.env) < .55, R = Math.min(W * .47, H * .36, 330), cx = W / 2, cy = H * .47;
  const T = dark ? ['#8a5a1c', '#e2b45e', '#fff0c0'] : ['#5b1016', '#a81d28', '#e9767a'];
  const back = document.createElement('canvas'); back.width = c.width; back.height = c.height; const b = back.getContext('2d'); b.scale(k, k);
  // стол, ткань, пяльцы
  b.fillStyle = dark ? '#e9dcc6' : '#4a2f22'; b.fillRect(0, 0, W, H); const vg = b.createRadialGradient(cx, cy, R * .6, cx, cy, Math.max(W, H) * .8); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#0007'); b.fillStyle = vg; b.fillRect(0, 0, W, H);
  b.save(); b.shadowColor = '#0008'; b.shadowBlur = 40; b.shadowOffsetY = 18; b.fillStyle = d.env; b.beginPath(); b.arc(cx, cy, R + 9, 0, 7); b.fill(); b.restore();
  b.save(); b.beginPath(); b.arc(cx, cy, R, 0, 7); b.clip(); b.fillStyle = d.env; b.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  for (let i = -R; i < R; i += 2) { b.fillStyle = `rgba(255,255,255,${.03 + Math.random() * .06})`; b.fillRect(cx - R, cy + i, 2 * R, 1); b.fillStyle = `rgba(0,0,0,${.03 + Math.random() * .07})`; b.fillRect(cx + i, cy - R, 1, 2 * R); }
  const sh = b.createRadialGradient(cx - R * .3, cy - R * .4, R * .2, cx, cy, R); sh.addColorStop(0, '#ffffff22'); sh.addColorStop(.75, '#0000'); sh.addColorStop(1, '#0006'); b.fillStyle = sh; b.fillRect(cx - R, cy - R, 2 * R, 2 * R); b.restore();
  for (const [r, l, col] of [[R + 7, 15, '#8f5a2c'], [R + 5, 9, '#c98d50'], [R + 3, 2, '#efc48a']]) { b.strokeStyle = col; b.lineWidth = l; b.beginPath(); b.arc(cx, cy, r, 0, 7); b.stroke(); }
  b.fillStyle = '#c9a24d'; b.beginPath(); b.roundRect(cx - 15, cy - R - 27, 30, 20, 5); b.fill(); b.fillStyle = '#8b6a25'; b.beginPath(); b.arc(cx, cy - R - 31, 8, 0, 7); b.fill();
  // стежки: [x1,y1,x2,y2]
  const S = [], size = R * .52, gap = R * .56;
  const cross = y => { const p = Math.max(2, R / 84), n = 3; for (let q = 0; q < n * 16; q++) for (let r = 0; r < 8; r++) { const ch = HORNS[r][q % 16]; if (ch !== '#') continue; const X = cx + (q - n * 8 + 1.5) * p, Y = y + (r - 3) * p; S.push([X, Y, X + p, Y + p, 1], [X + p, Y, X, Y + p, 1]); } };
  const satin = (name, y) => { const m = nameMask(d, name, R * 1.55, size), ox = cx - m.w / 2, oy = y - m.s * .74; for (let q = -m.h * .4; q < m.w + m.h * .4; q += 1.55) { let a = null; for (let r = 0; r <= m.h; r++) { const X = q + (m.h / 2 - r) * .38, on = m.on(X, r); if (on && a === null) a = r; if (a !== null && (!on || r - a > 24)) { if (r - a > 1) S.push([ox + q + (m.h / 2 - a) * .38, oy + a - .6, ox + X, oy + r + .4, 0]); a = on ? r : null; } } } };
  cross(cy - R * .68); satin(w.groom, cy - gap / 2 - R * .02); const mid = S.length; satin(w.bride, cy + gap / 2 + R * .06); cross(cy + R * .70);
  let done = 0, nx = W, ny = H; const dur = 7;
  const stitch = ([a, e, f, g, small]) => { b.lineCap = 'round'; for (const [col, l, o] of [['#0006', 2.2, .9], [T[0], 2, 0], [T[1], small ? 1.3 : 1.45, -.15]]) { b.strokeStyle = col; b.lineWidth = l; b.beginPath(); b.moveTo(a + o, e + o); b.lineTo(f + o, g + o); b.stroke(); } b.strokeStyle = T[2]; b.lineWidth = .7; b.globalAlpha = .85; b.beginPath(); b.moveTo(a * .72 + f * .28, e * .72 + g * .28); b.lineTo(a * .4 + f * .6, e * .4 + g * .6); b.stroke(); b.globalAlpha = 1; };
  await run(st, dur + 1.1, t => {
    const p = clamp((t - .5) / (dur - .5)), to = Math.floor(p * S.length); while (done < to) stitch(S[done++]);
    x.drawImage(back, 0, 0, W, H); const s = S[Math.max(0, done - 1)], bob = Math.abs(Math.sin(t * 13)), end = ease((t - dur) / .8); 
    const tx = done ? s[2] : cx - R * .7, ty = done ? s[3] : cy - R * .7; nx += (tx - nx) * .28; ny += (ty - ny) * .28; const px = nx + end * W * .8, py = ny + end * H * .1 - bob * 13 * (1 - end), L = Math.min(118, R * .5);
    x.save(); x.translate(px, py); x.rotate(-.72); // игла: остриё в точке стежка
    const ex = L * .95; x.shadowColor = '#0007'; x.shadowBlur = 7; x.shadowOffsetX = 5 + bob * 8; x.shadowOffsetY = 9 + bob * 10; const g = x.createLinearGradient(0, -3, 0, 3); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#cfd6de'); g.addColorStop(1, '#6c7680'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .4, -3.2, L, -2.6); x.arc(L, 0, 2.6, -1.57, 1.57); x.quadraticCurveTo(L * .4, 3.2, 0, 0); x.fill(); x.shadowColor = '#0000'; x.fillStyle = '#4b4038'; x.beginPath(); x.ellipse(ex - 5, 0, 6, 1.1, 0, 0, 7); x.fill(); x.restore();
    const hx = px + Math.cos(-.72) * (ex - 5), hy = py + Math.sin(-.72) * (ex - 5); for (const [col, l] of [[T[0], 2.6], [T[1], 1.6]]) { x.strokeStyle = col; x.lineWidth = l; x.beginPath(); x.moveTo(tx, ty); x.bezierCurveTo(tx + 40, ty + 90 + bob * 20, hx + 70, hy + 90, hx, hy); x.stroke(); }
  });
}

// ——— созвездие над юртами ———
async function stars(st, w) {
  const d = designOf(w.style), { x, W, H } = canvas(st), R = Math.random, P = [], w1 = Math.min(W * .88, 640), size = Math.min(W * .2, 120);
  for (const [n, y, late] of [[w.groom, H * .27, 0], [w.bride, H * .27 + size * 1.35, 1.1]]) { const m = nameMask(d, n, w1, size), g = Math.max(3.4, size / 24), L = []; for (let i = 0; i < 9000 && L.length < 420; i++) { const a = R() * m.w, b = R() * m.h; if (m.on(a, b) && !L.some(q => Math.abs(q[0] - a) < g && Math.abs(q[1] - b) < g)) L.push([a, b]); } L.sort((a, b) => a[0] - b[0]); const Q = L.map(([a, b], i) => ({ x: W / 2 - m.w / 2 + a, y: y + b, sx: R() * W, sy: R() * H * .72, t: .7 + late + i / L.length * 1.7, r: .7 + R() * 1.1, s: R() * 7 })); Q.forEach((q, i) => { q.to = Q.slice(Math.max(0, i - 14), i).filter(o => Math.hypot(o.x - q.x, o.y - q.y) < g * 2.1).slice(-2); }); P.push(...Q); }
  const far = Array.from({ length: 170 }, () => [R() * W, R() * H * .8, R() * 1.1 + .2, R() * 7]), sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#060b26'); sky.addColorStop(.55, '#182a63'); sky.addColorStop(.86, '#5a4b8c'); sky.addColorStop(1, '#c98a7a');
  const yurt = (a, b, s) => { x.fillStyle = '#0a0f22'; x.beginPath(); x.moveTo(a - s, b); x.lineTo(a - s, b - s * .5); x.quadraticCurveTo(a - s * .75, b - s * 1.12, a, b - s * 1.18); x.quadraticCurveTo(a + s * .75, b - s * 1.12, a + s, b - s * .5); x.lineTo(a + s, b); x.fill(); x.fillStyle = '#ffc66b'; x.shadowColor = '#ffb545'; x.shadowBlur = 24; x.fillRect(a - s * .16, b - s * .55, s * .32, s * .55); x.shadowBlur = 0; };
  await run(st, 5.6, t => {
    x.fillStyle = sky; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; for (const [a, b, r, s] of far) { x.globalAlpha = .3 + .5 * Math.abs(Math.sin(t * 1.5 + s)); x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    x.strokeStyle = '#ffe2a0'; x.lineWidth = .8; for (const q of P) { const p = ease((t - q.t) / 1); q.px = q.sx + (q.x - q.sx) * p; q.py = q.sy + (q.y - q.sy) * p; q.p = p; } 
    for (const q of P) { const a = ease((t - q.t - .9) / .6); if (a) for (const o of q.to) { x.globalAlpha = a * o.p * .55; x.beginPath(); x.moveTo(q.px, q.py); x.lineTo(o.px, o.py); x.stroke(); } }
    for (const q of P) { x.globalAlpha = .55 + .45 * Math.abs(Math.sin(t * 3 + q.s)); x.fillStyle = q.p > .98 ? '#fff3cf' : '#fff'; const r = q.r * (1 + .5 * q.p); x.beginPath(); x.arc(q.px, q.py, r, 0, 7); x.fill(); if (q.r > 1.5) { x.globalAlpha *= .25; x.beginPath(); x.arc(q.px, q.py, r * 3, 0, 7); x.fill(); } }
    x.globalAlpha = 1; x.fillStyle = '#0a0f22'; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W + 12; i += 12) x.lineTo(i, H * .87 + Math.sin(i / W * 7) * H * .012); x.lineTo(W, H); x.fill(); yurt(W * .24, H * .885, W < 600 ? 44 : 70); yurt(W * .7, H * .895, W < 600 ? 60 : 96);
  });
}

// ——— шашу: конфеты и монеты осыпают карточку ———
async function shashu(st, w, src) {
  const im = el('img', 'under'); im.src = src; im.alt = ''; st.prepend(im); const { c, x, W, H } = canvas(st); c.style.zIndex = 2; const R = Math.random, C = ['#d6293e', '#f2a516', '#1f9d8b', '#7a3fb0', '#e8578f', '#2c6fd1'];
  const P = Array.from({ length: Math.min(210, 90 + W / 6 | 0) }, () => ({ x: W * (.5 + (R() - .5) * .3), y: H * 1.02, vx: (R() - .5) * W * 1.15, vy: -H * (1.15 + R() * .95), t: R() * 1.5, a: R() * 7, va: (R() - .5) * 9, s: 13 + R() * 13, coin: R() < .4, c: C[R() * 6 | 0], f: R() * 7 }));
  await run(st, 4.4, t => {
    x.clearRect(0, 0, W, H); im.style.transform = `scale(${.72 + .28 * out((t - .4) / 1.6)})`; im.style.filter = `blur(${14 * (1 - ease((t - .5) / 1.8))}px)`; im.style.opacity = ease(t / .9);
    for (const p of P) { const q = t - p.t; if (q < 0) continue; const X = p.x + p.vx * q * .62, Y = p.y + p.vy * q + H * .98 * q * q; if (Y > H + 60) continue; x.save(); x.translate(X, Y); x.rotate(p.a + p.va * q); x.shadowColor = '#0005'; x.shadowBlur = 6; x.shadowOffsetY = 4;
      if (p.coin) { x.scale(1, .2 + .8 * Math.abs(Math.cos(q * 6 + p.f))); const g = x.createLinearGradient(-p.s, -p.s, p.s, p.s); g.addColorStop(0, '#fff0b4'); g.addColorStop(.5, '#dba63a'); g.addColorStop(1, '#94631a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, p.s * .8, 0, 7); x.fill(); x.shadowColor = '#0000'; x.strokeStyle = '#8a5b16'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, p.s * .6, 0, 7); x.stroke(); }
      else { const s = p.s; x.fillStyle = p.c; x.beginPath(); x.moveTo(-s * .6, 0); x.lineTo(-s * 1.35, -s * .55); x.lineTo(-s * 1.15, 0); x.lineTo(-s * 1.35, s * .55); x.closePath(); x.moveTo(s * .6, 0); x.lineTo(s * 1.35, -s * .55); x.lineTo(s * 1.15, 0); x.lineTo(s * 1.35, s * .55); x.closePath(); x.fill(); x.beginPath(); x.ellipse(0, 0, s * .8, s * .55, 0, 0, 7); x.fill(); x.shadowColor = '#0000'; x.fillStyle = '#ffffffb0'; x.beginPath(); x.ellipse(-s * .2, -s * .22, s * .36, s * .1, -.3, 0, 7); x.fill(); }
      x.restore(); }
  });
}

// ——— два аққу складывают сердце ———
async function aqqu(st, w) {
  const d = designOf(w.style), im = new Image(); im.src = '/art/swan.webp'; await im.decode(); const { x, W, H } = canvas(st), sw = Math.min(W * 1.02, H * .7, 760), wy = H * .74, bg = x.createLinearGradient(0, 0, 0, H); [[0, '#f7c6b4'], [.45, '#f6dfd2'], [.62, '#cfe0ea'], [.63, '#7fb0c9'], [1, '#22566f']].forEach(q => bg.addColorStop(...q));
  await run(st, 5.4, t => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = '#fff6df'; x.globalAlpha = .9; x.beginPath(); x.arc(W / 2, H * .25, Math.min(W * .4, H * .2), 0, 7); x.fill();
    const p = ease(t / 2.7), off = (1 - p) * W * .85, dy = Math.sin(t * 2.2) * 3; const rip = (cx, a) => { x.strokeStyle = '#fff'; x.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const q = (t * .45 + i / 5) % 1; x.globalAlpha = (1 - q) * a; x.beginPath(); x.ellipse(cx, wy + sw * .02, sw * (.2 + q * .4), sw * (.025 + q * .05), 0, 0, 7); x.stroke(); } };
    rip(W / 2 - off - sw * .2, .5); rip(W / 2 + off + sw * .2, .5); x.globalAlpha = 1; const sh = sw * im.height / im.width, top = wy - sh * .93 + dy;
    for (const f of [-1, 1]) { x.save(); x.translate(W / 2 + f * off, 0); x.scale(-f, 1); x.save(); x.globalAlpha = .2; x.translate(0, 2 * (top + sh) - sh * .1); x.scale(1, -1); x.drawImage(im, -sw / 2, top, sw, sh); x.restore(); x.drawImage(im, -sw / 2, top, sw, sh); x.restore(); }
    const g = ease((t - 2.6) / .8); if (g) { x.globalAlpha = g; x.textAlign = 'center'; let s = Math.min(W * .15, 92); x.font = fontOf(d, s); const m = Math.max(x.measureText(w.groom).width, x.measureText(w.bride).width); if (m > W * .86) { s *= W * .86 / m; x.font = fontOf(d, s); } x.fillStyle = '#8c3a4c'; x.fillText(w.groom, W / 2, H * .24 + (1 - g) * 18); x.fillText(w.bride, W / 2, H * .24 + s * 1.15 + (1 - g) * 18); x.globalAlpha = 1; }
  });
}

// ——— юрта: готовый ролик ———
async function yurt(st, w, src, who) {
  const v = el('video', 'film', '<source src="/art/yurt.mp4" type="video/mp4"><source src="/art/yurt.webm" type="video/webm">'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.poster = '/art/yurt.webp'; st.prepend(v);
  const cap = el('p', 'hint top'); cap.textContent = who ? who + ', төрлетіңіз!' : 'Төрлетіңіз!'; cap.append(el('small', '', 'Добро пожаловать')); st.append(cap);
  const end = new Promise(r => { v.onended = r; v.lastElementChild.onerror = r; v.onerror = r; st.stop = r; });
  try { await v.play(); } catch { if (st.over) return; const b = el('button', 'btn gold big play', 'Есікті ашу · Открыть'); st.append(b); await Promise.race([end, new Promise(r => b.onclick = () => { b.remove(); v.play().then(r, r); })]); }
  cap.classList.add('late'); await Promise.race([end, wait(12000)]);
}

// ——— конверт ———
async function envelope(st, w, src, who) {
  const a = art(w.style, 1), d = designOf(w.style); st.style.setProperty('--e', d.env); st.style.setProperty('--art', `url(${a})`);
  st.insertAdjacentHTML('afterbegin', `<img class="bk" src="${a}" alt=""><div class="env"><div class="back"></div><div class="slip"><img src="${src}" alt=""></div><div class="front"><i></i><i></i><i></i></div><div class="flap"><i></i><i></i></div><button class="seal" aria-label="Открыть приглашение"><img src="/art/seal.webp" alt=""></button></div>`);
  const p = el('p', 'hint'); p.textContent = who ? who + ', сізге хат келді' : 'Сізге хат келді'; p.append(el('small', '', 'Мөрді басыңыз · Нажмите на печать')); st.append(p);
  await new Promise(r => { st.querySelector('.seal').onclick = r; st.stop = r; }); if (st.over) return; st.classList.add('go'); await wait(1150); st.classList.add('up'); await wait(950); st.classList.add('pop'); await wait(250);
}
const KIND = { yurt, sew, envelope, aqqu, stars, shashu };
// показать открытие; промис завершается, когда приглашение видно
export async function play(id, w, src, who = '') {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const st = el('div', 'stage'), sk = el('button', 'pass', 'Өткізу · Пропустить'); st.append(sk); document.body.append(st); const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
  const leave = () => { st.over = true; st.stop?.(); }; sk.onclick = leave; addEventListener('popstate', leave, { once: true });
  try { await Promise.race([KIND[openingOf(id).id](st, w, src, who), new Promise(r => { const s = st.stop; sk.addEventListener('click', r); })]); } catch (e) { console.warn('Открытие не показано:', e.message); }
  st.over = true; removeEventListener('popstate', leave); document.body.style.overflow = was; st.classList.add('gone'); setTimeout(() => st.remove(), 800);
}
