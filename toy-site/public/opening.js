// Как открывается приглашение: показ идёт поверх страницы и всегда заканчивается, даже если что-то не загрузилось.
import { designOf, art } from '/invite.js';
export const OPENINGS = [
  { id: 'yurt', name: 'Юрта собирается' }, { id: 'tulips', name: 'Тюльпаны распускаются' }, { id: 'sew', name: 'Имена вышиваются' }, { id: 'envelope', name: 'Конверт с печатью' },
];
export const openingOf = id => OPENINGS.find(o => o.id === id) || OPENINGS[0];
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

// f(секунды) рисует кадр; закончили через dur секунд или когда нажали «Пропустить»
const run = (st, dur, f) => new Promise((ok, no) => { let t0; requestAnimationFrame(function step(t) { if (st.over) return ok(); t0 ??= t; const s = (t - t0) / 1000; try { f(Math.min(s, dur)); } catch (e) { return no(e); } s < dur ? requestAnimationFrame(step) : ok(); }); });
const fontOf = (d, s) => `${d.st || '400'} ${s}px ${d.f}, serif`;
function nameMask(d, name, w, max) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let s = max; x.font = fontOf(d, s); const m = x.measureText(name).width; if (m > w) s *= w / m;
  c.width = Math.ceil(w) + 24; c.height = Math.ceil(s * 1.5); x.font = fontOf(d, s); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(name, c.width / 2, s * 1.08);
  const D = x.getImageData(0, 0, c.width, c.height).data; return { w: c.width, h: c.height, s, on: (a, b) => a >= 0 && b >= 0 && a < c.width && b < c.height && D[((b | 0) * c.width + (a | 0)) * 4 + 3] > 110 };
}

// ——— вышивка: гладь по форме букв, камера идёт за иглой и в конце отъезжает ———
const HORNS = ['..###...###..', '.#...#.#...#.', '#..#..#..#..#', '#.#.#.#.#.#.#', '#...#.#.#...#', '.###..#..###.', '......#......', '.....###.....'];
async function sew(st, w) {
  const im = new Image(); im.src = '/art/hoop.webp'; await im.decode(); if (st.over) return;
  const d = designOf(w.style), H = innerHeight, W = Math.min(innerWidth, H * .62), k = Math.min(2, devicePixelRatio || 1), c = el('canvas', 'cv mid'); st.classList.add('wood'); c.width = W * k; c.height = H * k; c.style.width = W + 'px'; st.prepend(c);
  const x = c.getContext('2d'), Z = 2.7, kk = Math.min(k * Z * .85, 4000 / H), ih = Math.max(H, W * im.height / im.width), iw = ih * im.width / im.height, R = iw * 3.55 / 8, cx = W / 2, cy = H / 2, T = ['#5c0a12', '#b3192a', '#ff8d93'];
  const back = document.createElement('canvas'); back.width = W * kk; back.height = H * kk; const b = back.getContext('2d'); b.scale(kk, kk); b.drawImage(im, cx - iw / 2, cy - ih / 2, iw, ih); b.lineCap = 'round';
  const S = [], size = R * .52, gap = R * .56;
  const cross = y => { const p = Math.max(2, R / 84), n = 3; for (let q = 0; q < n * 16; q++) for (let r = 0; r < 8; r++) if (HORNS[r][q % 16] === '#') { const X = cx + (q - n * 8 + 1.5) * p, Y = y + (r - 3) * p; S.push([X, Y, X + p, Y + p, 1], [X + p, Y, X, Y + p, 1]); } };
  const satin = (name, y) => { const m = nameMask(d, name, R * 1.5, size), ox = cx - m.w / 2, oy = y - m.s * .74; for (let q = -m.h * .4; q < m.w + m.h * .4; q += 1.3) { let a = null; for (let r = 0; r <= m.h; r++) { const X = q + (m.h / 2 - r) * .38, on = m.on(X, r); if (on && a === null) a = r; if (a !== null && (!on || r - a > 24)) { if (r - a > 1) S.push([ox + q + (m.h / 2 - a) * .38, oy + a - .5 - Math.random() * .5, ox + X, oy + r + .3 + Math.random() * .4, 0]); a = on ? r : null; } } } };
  cross(cy - R * .66); satin(w.groom, cy - gap / 2 - R * .02); satin(w.bride, cy + gap / 2 + R * .06); cross(cy + R * .70);
  const line = (a, e, f, g, col, l, o = 0) => { b.strokeStyle = col; b.lineWidth = l; b.beginPath(); b.moveTo(a + o, e + o); b.lineTo(f + o, g + o); b.stroke(); };
  const stitch = ([a, e, f, g, small]) => { line(a, e, f, g, '#2a0a0855', small ? 1.4 : 2.1, .8); line(a, e, f, g, T[0], small ? 1.05 : 1.6); line(a, e, f, g, T[1], small ? .8 : 1.2, -.1); b.setLineDash([.8, 1]); line(a, e, f, g, '#ff6f7a66', .7, -.15); b.setLineDash([]); line(a * .7 + f * .3, e * .7 + g * .3, a * .38 + f * .62, e * .38 + g * .62, T[2] + 'aa', .34, -.25); };
  const dur = 8.6, A = -.72, ca = Math.cos(A), sa = Math.sin(A), L = R * .5; let done = 0, nx = S[0][0], ny = S[0][1], fx = cx, fy = cy, last = 0;
  await run(st, dur + 1.5, t => {
    const dt = Math.min(.05, t - last), f = 1 - Math.exp(-dt * 16), slow = 1 - Math.exp(-dt * 3.2); last = t;
    const to = Math.floor(clamp((t - .7) / (dur - .7)) ** .92 * S.length); while (done < to) stitch(S[done++]);
    const s = S[Math.max(0, done - 1)], pull = Math.abs(Math.sin(done / 9)), off = ease((t - dur) / 1), z = 1 + (Z - 1) * ease((t - .1) / 1.3) * (1 - ease((t - dur + 1.1) / 1.7)), zoom = (z - 1) / (Z - 1);
    nx += (s[2] - nx) * f; ny += (s[3] - ny) * f; fx += ((nx + L * .22) - fx) * slow; fy += ((ny - L * .06) - fy) * slow;
    const vx = cx + (fx - cx) * zoom, vy = cy + (fy - cy) * zoom, hw = W / 2 / z, hh = H / 2 / z, ux = Math.min(W - hw, Math.max(hw, vx)), uy = Math.min(H - hh, Math.max(hh, vy));
    x.setTransform(k * z, 0, 0, k * z, k * (W / 2 - ux * z), k * (H / 2 - uy * z)); x.imageSmoothingQuality = 'high'; x.drawImage(back, 0, 0, W, H);
    const px = nx + ca * L * .3 * pull + off * W, py = ny + sa * L * .3 * pull - off * H * .25, hx = px + ca * L * .93, hy = py + sa * L * .93, lift = 2 + pull * 9;
    const thread = (o, cols) => { for (const [col, l] of cols) { x.strokeStyle = col; x.lineWidth = l; x.beginPath(); x.moveTo(nx + o * .1, ny + o * .1); x.bezierCurveTo(nx + L * .1 + o, ny + L * (.62 - .2 * pull) + o, hx + L * .42 + o, hy + L * .62 + o, hx + o, hy + o); x.stroke(); } };
    x.lineCap = 'round'; if (off < 1) thread(lift * .7, [['#0003', 1.6]]); thread(0, [[T[0], 1.35], [T[1], .95], ['#ff8d9377', .3]]);
    const body = o => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .35, -1.35, L * .9, -1.5); x.quadraticCurveTo(L, -1.7, L, 0); x.quadraticCurveTo(L, 1.7, L * .9, 1.5); x.quadraticCurveTo(L * .35, 1.35, 0, 0); x.fill(); };
    x.save(); x.translate(px + lift * .6, py + lift); x.rotate(A); x.fillStyle = '#0000003a'; x.filter = 'blur(1.5px)'; body(); x.restore();
    x.save(); x.translate(px, py); x.rotate(A); const g = x.createLinearGradient(0, -1.6, 0, 1.6); [[0, '#8d96a0'], [.25, '#ffffff'], [.5, '#c3cad2'], [.75, '#59626c'], [1, '#a9b2bb']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; body(); x.fillStyle = '#6a4a3a'; x.beginPath(); x.ellipse(L * .93, 0, L * .035, .55, 0, 0, 7); x.fill(); x.restore();
    x.setTransform(k, 0, 0, k, 0, 0); const v = x.createRadialGradient(W / 2, H / 2, W * .35, W / 2, H / 2, H * .62); v.addColorStop(0, '#0000'); v.addColorStop(1, `rgba(20,8,4,${.25 + .4 * zoom})`); x.fillStyle = v; x.fillRect(0, 0, W, H);
  });
}

// ——— готовые ролики: юрта и тюльпаны ———
async function film(st, w, who, id) {
  const v = el('video', 'film', `<source src="/art/${id}.mp4" type="video/mp4"><source src="/art/${id}.webm" type="video/webm">`); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.poster = `/art/${id}.webp`; st.prepend(v); const d = designOf(w.style);
  if (id === 'yurt') { const cap = el('p', 'hint top late'); cap.textContent = who ? who + ', төрлетіңіз!' : 'Төрлетіңіз!'; cap.append(el('small', '', 'Добро пожаловать')); st.append(cap); }
  else { const n = el('div', 'names'); n.style.fontFamily = d.f + ',serif'; n.style.fontSize = `min(${Math.min(17, 128 / Math.max(w.groom.length, w.bride.length)).toFixed(1)}vw, 12svh, 110px)`; if (d.st) { n.style.fontStyle = /italic/.test(d.st) ? 'italic' : 'normal'; n.style.fontWeight = parseInt(d.st.replace(/\D/g, '')) || 400; } for (const q of [w.groom, w.bride]) { const e = el('span', ''); e.textContent = q; n.append(e); } st.append(n); }
  const end = new Promise(r => { v.onended = () => setTimeout(r, id === 'yurt' ? 0 : 1300); v.lastElementChild.onerror = r; v.onerror = r; st.stop = r; });
  v.onplaying = () => st.classList.add('on');
  try { await v.play(); } catch { if (st.over) return; const b = el('button', 'btn gold big play', 'Есікті ашу · Открыть'); if (id !== 'yurt') b.textContent = 'Ашу · Открыть'; st.append(b); await Promise.race([end, new Promise(r => b.onclick = () => { b.remove(); v.play().then(r, r); })]); }
  await Promise.race([end, wait(12000)]);
}
const yurt = (st, w, src, who) => film(st, w, who, 'yurt'), tulips = (st, w, src, who) => film(st, w, who, 'tulips');

// ——— конверт ———
async function envelope(st, w, src, who) {
  const a = art(w.style, 1), d = designOf(w.style); st.style.setProperty('--e', d.env); st.style.setProperty('--art', `url(${a})`);
  st.insertAdjacentHTML('afterbegin', `<img class="bk" src="${a}" alt=""><div class="env"><div class="back"></div><div class="slip"><img src="${src}" alt=""></div><div class="front"><i></i><i></i><i></i></div><div class="flap"><i></i><i></i></div><button class="seal" aria-label="Открыть приглашение"><img src="/art/seal.webp" alt=""></button></div>`);
  const p = el('p', 'hint'); p.textContent = who ? who + ', сізге хат келді' : 'Сізге хат келді'; p.append(el('small', '', 'Мөрді басыңыз · Нажмите на печать')); st.append(p);
  await new Promise(r => { st.querySelector('.seal').onclick = r; st.stop = r; }); if (st.over) return; st.classList.add('go'); await wait(1150); st.classList.add('up'); await wait(950); st.classList.add('pop'); await wait(250);
}
const KIND = { yurt, tulips, sew, envelope };
// показать открытие; промис завершается, когда приглашение видно
export async function play(id, w, src, who = '') {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const st = el('div', 'stage'), sk = el('button', 'pass', 'Өткізу · Пропустить'); st.append(sk); document.body.append(st); const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
  const leave = () => { st.over = true; st.stop?.(); }; sk.onclick = leave; addEventListener('popstate', leave, { once: true });
  try { await Promise.race([KIND[openingOf(id).id](st, w, src, who), new Promise(r => { const s = st.stop; sk.addEventListener('click', r); })]); } catch (e) { console.warn('Открытие не показано:', e.message); }
  st.over = true; removeEventListener('popstate', leave); document.body.style.overflow = was; st.classList.add('gone'); setTimeout(() => st.remove(), 800);
}
