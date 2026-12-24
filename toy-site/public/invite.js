// Дизайны и текст пригласительных. Фоны в public/art нарисованы для этого сайта (исходники сцен: art/).
const FONTS = ['400 40px "Yeseva One"', '400 40px Prata', '600 40px "Vollkorn SC"', 'italic 500 40px Alegreya', '400 40px "Golos Text"', '600 40px "Golos Text"', 'italic 600 40px "Cormorant Garamond"', '600 40px Oswald'];
let fontsReady = null;
const loadFonts = () => fontsReady || (fontsReady = Promise.all(FONTS.map(f => document.fonts.load(f, 'Аәқңөұүі&14').catch(() => {}))));
const pics = {};
const pic = src => pics[src] || (pics[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[src]; no(new Error('Не загрузился фон приглашения. Обновите страницу')); }; i.src = src; }));

const LIGHT = ['#fff3cf', '#e9bf6c', '#c08a35', '#f7dd9d'], DEEP = ['#b98533', '#8f5f1b', '#6f4712', '#a87427'];
// box: верх и низ места под текст, w: ширина текста, fx: что летает на странице гостя
const DESIGNS = [
  { id: 'barqyt', name: 'Барқыт', box: [385, 1100], w: 720, ink: '#fbf4e2', foil: LIGHT, f: '"Yeseva One"', size: 104, env: '#f3e7cf', fx: 'gold' },
  { id: 'aq', name: 'Ақ гүл', box: [235, 1090], w: 640, ink: '#4a3f35', foil: DEEP, f: 'Prata', size: 96, env: '#e9cdb8', fx: 'petal' },
  { id: 'qyz', name: 'Қызғалдақ', box: [330, 1040], w: 760, ink: '#4b2a1e', foil: ['#d8432c', '#a81d1b', '#7f1015', '#c23322'], f: '"Yeseva One"', size: 104, env: '#b5301f', fx: 'petal', petal: '#e2513a' },
  { id: 'tun', name: 'Түнгі дала', box: [150, 940], w: 660, ink: '#eef2ff', foil: LIGHT, f: 'Prata', size: 92, env: '#22408c', fx: 'gold' },
  { id: 'alma', name: 'Алма гүлі', box: [270, 1060], w: 720, ink: '#5a3438', foil: ['#c4607a', '#9c3f59', '#7d2c45', '#b5526c'], f: 'Alegreya', st: 'italic 500', size: 124, env: '#efc4c6', fx: 'petal' },
  { id: 'zhibek', name: 'Жібек', box: [320, 1140], w: 640, ink: '#4f3a2e', foil: DEEP, f: '"Cormorant Garamond"', st: 'italic 600', size: 128, env: '#d9a98a', fx: 'petal' },
  { id: 'bordo', name: 'Алқа', box: [330, 1010], w: 610, ink: '#fdeedd', foil: LIGHT, f: '"Vollkorn SC"', st: '600', size: 88, env: '#7b1328', fx: 'gold' },
  { id: 'qara', name: 'Қара алтын', box: [340, 1020], w: 740, ink: '#f4e9d2', foil: LIGHT, f: '"Vollkorn SC"', st: '600', size: 104, env: '#1d1a17', fx: 'gold' },
  { id: 'syrmaq', name: 'Сырмақ', box: [200, 1150], w: 640, ink: '#2b211a', foil: ['#c2271f', '#a01d18', '#7e1512', '#b3231c'], f: '"Yeseva One"', size: 100, env: '#a81e22', fx: 'gold' },
  { id: 'kumis', name: 'Күміс', box: [350, 1070], w: 780, ink: '#f1eef2', foil: ['#ffffff', '#cfd6dc', '#98a2ab', '#eef2f5'], dark: 1, f: '"Vollkorn SC"', st: '600', size: 104, env: '#3a1f33', fx: 'gold' },
  { id: 'vitraj', name: 'Витраж', box: [262, 1150], w: 600, ink: '#2a2333', foil: ['#1c5fb8', '#6a2a8c', '#b01d3f', '#6a2a8c'], f: 'Prata', size: 92, env: '#143b7a', fx: 'gold' },
  { id: 'almaty', name: 'Алматы', box: [80, 850], w: 740, ink: '#4b2a55', foil: ['#7d3b86', '#a03f62', '#5c2a72', '#8a3d7c'], f: '"Yeseva One"', size: 100, env: '#6b4b86', fx: 'gold' },
  { id: 'aqqu', name: 'Аққу', box: [80, 800], w: 700, ink: '#1f3f55', foil: ['#2f6f95', '#1c4a6b', '#14384f', '#2a6288'], f: '"Cormorant Garamond"', st: 'italic 600', size: 120, env: '#7fa8bf', fx: 'petal', petal: '#ffffff' },
  { id: 'sharlar', name: 'Шарлар', box: [200, 965], w: 560, ink: '#17435a', foil: ['#c62828', '#a01f3c', '#8a1b2b', '#b92a2a'], f: '"Yeseva One"', size: 90, env: '#4f9dbb', fx: 'gold' },
  { id: 'meruert', name: 'Меруерт', box: [240, 1090], w: 720, ink: '#5a4438', foil: DEEP, f: '"Cormorant Garamond"', st: 'italic 600', size: 130, env: '#e6cdb8', fx: 'petal' },
  { id: 'malahit', name: 'Малахит', box: [215, 1135], w: 640, ink: '#eef7f1', foil: LIGHT, f: '"Yeseva One"', size: 100, env: '#0b5a42', fx: 'gold' },
  { id: 'neon', name: 'Неон', box: [385, 1050], w: 760, ink: '#f6efff', foil: ['#ffffff', '#ffb3d6', '#ff6cad', '#ffd9ea'], dark: 1, glow: '#ff2f7e', f: '"Yeseva One"', size: 108, env: '#1d1533', fx: 'gold' },
  { id: 'saukele', name: 'Сәукеле', box: [310, 1230], w: 620, ink: '#4a2a22', foil: ['#b3202c', '#8f1220', '#6d0c17', '#a81d28'], f: 'Prata', size: 98, env: '#8f1220', fx: 'gold' },
  { id: 'dala', name: 'Гүлді дала', box: [110, 900], w: 760, ink: '#4a3423', foil: ['#d0402a', '#ad2419', '#86150f', '#c0331f'], f: 'Alegreya', st: 'italic 500', size: 126, env: '#d9a441', fx: 'petal', petal: '#e63b22' },
  { id: 'bilet', name: 'Билет', box: [265, 950], w: 740, ink: '#1d2b2b', foil: ['#c2271f', '#a01d18', '#7e1512', '#b3231c'], f: 'Oswald', st: '600', size: 104, env: '#0f8b8d', fx: 'gold' },
];
const OLD = { shan: 'barqyt', saray: 'aq', oyu: 'bordo', kok: 'alma', min: 'aq', altyn: 'qara', aspan: 'tun', lav: 'alma' };
export const designOf = id => DESIGNS.find(d => d.id === id) || DESIGNS.find(d => d.id === OLD[id]) || DESIGNS[0];
export const art = (id, small) => `/art/${designOf(id).id}${small ? '-s' : ''}.webp`;

const BODY = '"Golos Text", sans-serif';
function blocks(d, t) {
  const B = [{ text: t.greet, font: `600 31px ${BODY}`, size: 31, lh: 1.35, ls: 1 }, { gap: 22 }];
  for (const [i, n] of [t.groom, '&', t.bride].entries()) B.push(i === 1 ? { text: n, font: `400 46px Prata, serif`, size: 46, lh: 1.5, foil: 1 } : { text: n, font: `${d.st || '400'} ${d.size}px ${d.f}, serif`, size: d.size, lh: 1.08, foil: 1, fit: 1 });
  B.push({ gap: 26 }, { text: t.txt, font: `400 32px ${BODY}`, size: 32, lh: 1.36 }, { gap: 28 });
  B.push(t.big ? { date: t.big, h: 132, f: /italic/.test(d.st) ? 'Prata' : d.f, st: /italic/.test(d.st) ? '400' : d.st || '400' } : { text: t.when, font: `600 32px ${BODY}`, size: 32, lh: 1.35, foil: 1 });
  B.push({ gap: 24 });
  if (t.where) B.push({ text: t.where, font: `600 31px ${BODY}`, size: 31, lh: 1.35 }, { gap: 16 });
  if (t.hosts) B.push({ text: t.hosts, font: `400 27px ${BODY}`, size: 27, lh: 1.3, dim: 1 });
  return B;
}
const scaled = (f, s) => f.replace(/([\d.]+)px/, (_, n) => n * s + 'px');
function layout(x, B, w, s) {
  return B.map(b => {
    if (b.gap) return { h: b.gap * s }; if (b.date) return { b, h: b.h * s };
    let k = s; x.font = scaled(b.font, k);
    if (b.fit) while (x.measureText(b.text).width > w && k > .2) { k *= .95; x.font = scaled(b.font, k); }
    // строки выравниваем по длине, чтобы последнее слово не висело одно
    const wrap = (p, w) => { const R = []; let l = ''; for (const q of p.split(' ')) { const n = l ? l + ' ' + q : q; if (l && x.measureText(n).width > w) { R.push(l); l = q; } else l = n; } R.push(l); return R; };
    const lines = b.text.split('\n').flatMap(p => { let R = wrap(p, w); for (let q = w * .96; q > w * .5; q *= .96) { const T = wrap(p, q); if (T.length > R.length || T.some(l => x.measureText(l).width > q)) break; R = T; } return R; });
    const lh = b.size * k * b.lh; return { b, k, lines, lh, h: lh * lines.length };
  });
}
function foil(x, d, y, h, w) { const g = x.createLinearGradient(540 - w / 2, y, 540 + w / 2, y + h); d.foil.forEach((c, i) => g.addColorStop([0, .35, .62, 1][i], c)); return g; }
function draw(x, d, t) {
  const [top, bot] = d.box, dark = d.dark || d.foil === LIGHT; let s = 1.2, L;
  do { s -= .03; L = layout(x, blocks(d, t), d.w, s); } while (s > .4 && L.reduce((a, l) => a + l.h, 0) > bot - top);
  let y = top + (bot - top - L.reduce((a, l) => a + l.h, 0)) / 2;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (dark) { x.shadowColor = d.glow || 'rgba(0,0,0,.5)'; x.shadowBlur = d.glow ? 16 : 10; x.shadowOffsetY = d.glow ? 0 : 3; }
  for (const l of L) {
    if (l.lines) { x.font = scaled(l.b.font, l.k); x.globalAlpha = l.b.dim ? .82 : 1; x.fillStyle = l.b.foil ? foil(x, d, y, l.h, d.w * .8) : d.ink; l.lines.forEach((q, i) => x.fillText(q, 540, y + i * l.lh + l.lh * .77)); x.globalAlpha = 1; }
    else if (l.b) {
      const { date: D, f, st } = l.b, my = y + l.h / 2, g = foil(x, d, y, l.h, 460 * s);
      x.fillStyle = g; x.font = `${st} ${132 * s}px ${f}, serif`; const half = Math.max(80 * s, x.measureText(D.d).width / 2 + 34 * s); x.fillText(D.d, 540, my + 46 * s);
      x.strokeStyle = g; x.lineWidth = 2; const side = 190 * s;
      for (const [k, two] of [[-1, D.m], [1, [D.y, D.t]]]) {
        const cx = 540 + k * (half + side / 2); for (const yy of [-46, 46]) { x.beginPath(); x.moveTo(cx - side / 2, my + yy * s); x.lineTo(cx + side / 2, my + yy * s); x.stroke(); }
        x.fillStyle = d.ink; x.font = `600 ${31 * s}px ${BODY}`; two.length === 1 ? x.fillText(two[0], cx, my + 11 * s) : two.forEach((q, i) => x.fillText(q, cx, my + (i ? 31 : -9) * s)); x.fillStyle = g;
      }
    }
    y += l.h;
  }
}

/* --- текст --- */
const BACK=/[аоұыя]/i, FRONT=/[әөүіеэ]/i;
function genitive(w){ // қазақ тілі: ілік септік
  w=w.trim(); if(!w) return w;
  const vow=[...w.toLowerCase()].reverse().find(c=>/[аоұыяәөүіеэиуюё]/.test(c))||'а';
  const front = FRONT.test(vow) || /[иі]/.test(vow) || /ь$/.test(w);
  let last=w.slice(-1).toLowerCase(); if(last==='ь') last=w.slice(-2,-1).toLowerCase(); let c;
  if(/[аәеоөұүыіэяюиу]|[мнң]/.test(last) && !/[лрйзж]/.test(last)) c='н'; else if(/[лрйзж]/.test(last)) c='д'; else c='т';
  if(/[уи]/.test(last)) c='д';
  return w + c + (front?'ің':'ың');
}
function conj(w){ const l=(w||'').trim().slice(-1).toLowerCase(); return /[аәеиоөуұүыіэюялмнңрй]/.test(l)?'мен':/[жз]/.test(l)?'бен':'пен'; }
const KKM=['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'];
const RUM=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'], RUG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function when(w,lang){ const [y,m,d]=w.date.split('-').map(Number);
  if(lang==='kk') return w.approx?`${y} жылғы ${KKM[m-1]}, күні нақтыланады`:`${y} жылғы ${d} ${KKM[m-1]}, сағат ${w.time}`;
  return w.approx?`${RUM[m-1]} ${y}, дата уточняется`:`${d} ${RUG[m-1]} ${y}, в ${w.time}`; }
function one(w,name,lang){ const both=w.format==='single', kk=lang==='kk';
  return kk?{greet:name?`Құрметті ${name}!`:'Құрметті қонақтар!', txt:`Сіздерді ${both?'балаларымыз':'ұлымыз'} ${w.groom} ${conj(w.groom)} ${both?'':'келініміз '}${genitive(w.bride)} үйлену тойына арналған салтанатты ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!`, hosts:w.hosts?`Той иелері: ${w.hosts}`:'', timeLine:`сағат ${w.time}`}
    :{greet:name?`${name}!`:'Дорогие гости!', txt:`Приглашаем вас разделить с нами радость и стать почётными гостями на свадебном тое наших детей ${w.groom} и ${w.bride}.`, hosts:w.hosts?`С уважением, ${w.hosts}`:'', timeLine:`начало в ${w.time}`}; }
export function texts(w,name=''){ const L=w.lang==='ru'?'ru':'kk', t=one(w,name,L), [y,m,d]=w.date.split('-');
  const r={...t, when:when(w,L), where:[w.venue,w.address].filter(Boolean).join('\n'), groom:w.groom, bride:w.bride, big:w.approx?null:{d:String(+d), m:[L==='kk'?KKM[m-1]:RUG[m-1]], y, t:w.time}};
  if(w.lang==='both'){ const q=one(w,name,'ru'); if(!name) r.greet='Құрметті қонақтар! · Дорогие гости!'; r.txt+='\n'+(w.format==='meet'?q.txt:'Приглашаем вас на свадебный той наших детей'); r.when+='\n'+when(w,'ru'); if(r.big) r.big.m.push(RUM[m-1]); }
  return r; }
export const mapUrl = w => w.map || (w.venue||w.address ? `https://2gis.kz/almaty/search/${encodeURIComponent([w.venue,w.address].filter(Boolean).join(', '))}` : '');
export function message(w,name,link){ const t=texts({...w,lang:w.lang==='both'?'kk':w.lang},name), r=w.lang==='both'?texts({...w,lang:'ru'},name):null;
  return [`*${t.greet}*`,t.txt,r&&r.txt,'',t.when,r&&r.when,w.venue,'',`${w.lang==='ru'?'Приглашение и ответ':w.lang==='kk'?'Шақыру және жауап':'Шақыру және жауап / приглашение и ответ'}: ${link}`].filter(x=>x!=null&&x!==false).join('\n').replace(/\n{3,}/g,'\n\n').trim(); }
export const list = DESIGNS.map(({ id, name }) => ({ id, name }));
export async function render(w, name = '', scale = 1) {
  const d = designOf(w.style), [bg] = await Promise.all([pic(art(d.id, scale <= .5)), loadFonts()]);
  const c = document.createElement('canvas'); c.width = Math.round(1080 * scale); c.height = Math.round(1350 * scale);
  const x = c.getContext('2d'); x.scale(scale, scale); x.drawImage(bg, 0, 0, 1080, 1350); draw(x, d, texts(w, name)); return c;
}
