// Расчёт бюджета. Один и тот же код считает на главной, в кабинете и проверяет данные на сервере.
export const CATS = ['Тойхана', 'Тамада', 'Фото и видео'];
export const FORMATS = {
  classic: { name: 'Два тоя', sub: 'қыз ұзату и үйлену той отдельно', k: 1, prog: 1, other: 1 },
  single: { name: 'Один общий той', sub: 'обе семьи вместе', k: 1, prog: 1, other: 1 },
  small: { name: 'Камерный той', sub: 'только близкие', k: 0.5, prog: 0.5, other: 0.8 },
  modern: { name: 'Современная свадьба', sub: 'регистрация и вечер', k: 0.6, prog: 1, other: 1 },
  meet: { name: 'Без тоя', sub: 'ужин двух семей', k: 0.15, prog: 0, other: 0.3 },
};
// Стартовые суммы для Алматы. Зал, тамада и съёмка сверены с открытыми ценами (декабрь 2026, см. README),
// остальное: прикидка, которую пара заменяет своими ценами.
export const PER_HEAD = 20000;
export const ITEMS = [
  { k: 'tamada', name: 'Тамада', base: 500000, prog: true, cat: 'Тамада' },
  { k: 'photo', name: 'Фото и видео', base: 500000, prog: true, cat: 'Фото и видео' },
  { k: 'artists', name: 'Певцы и музыканты', base: 800000, prog: true },
  { k: 'clothes', name: 'Платье и костюм', base: 700000 },
  { k: 'rings', name: 'Кольца и сырға', base: 800000 },
  { k: 'kiit', name: 'Киіт и подарки', base: 1000000 },
  { k: 'decor', name: 'Декор и цветы', base: 500000 },
  { k: 'cake', name: 'Торт', base: 150000 },
  { k: 'cars', name: 'Кортеж', base: 200000 },
];
const round = n => Math.round(n / 1000) * 1000;
export const uzatuGuests = g => Math.round(g * 0.45) + 15;
// w: {format, guests, per_head, budget:{ключ: сумма}}, won: {категория: цена выбранного}
export function calc(w, won = {}) {
  const f = FORMATS[w.format], own = w.budget || {}, rows = [];
  const add = (k, name, sum, o = {}) => rows.push({ k, name, sum, ...o });
  if (won['Тойхана'] != null) add('hall', 'Тойхана', won['Тойхана'], { fixed: 'won' });
  else add('hall', 'Тойхана', w.guests * w.per_head, { fixed: 'auto', hint: `${w.guests} × ${w.per_head.toLocaleString('ru-RU')} ₸` });
  if (w.format === 'classic') add('uzatu', 'Қыз ұзату: зал', uzatuGuests(w.guests) * w.per_head, { fixed: 'auto', hint: `≈ ${uzatuGuests(w.guests)} гостей` });
  let prog = 0;
  for (const it of ITEMS) {
    const start = round(it.base * (it.prog ? f.prog : f.other)), sum = it.cat && won[it.cat] != null ? won[it.cat] : own[it.k] ?? start;
    if (it.prog) prog += sum;
    add(it.k, it.name, sum, it.cat && won[it.cat] != null ? { fixed: 'won' } : { est: own[it.k] == null });
  }
  if (w.format === 'classic') add('uzprog', 'Қыз ұзату: тамада, артисты, съёмка', prog, { fixed: 'auto', hint: 'как на основном тое' });
  return { rows, total: rows.reduce((a, r) => a + r.sum, 0) };
}
// тот же план в другом формате: гостей пересчитываем от выбранного формата
export function compare(w) {
  const k0 = FORMATS[w.format].k;
  return Object.keys(FORMATS).map(format => {
    const guests = format === w.format ? w.guests : Math.max(10, Math.round(w.guests / k0 * FORMATS[format].k));
    return { format, guests, total: calc({ ...w, format, guests }).total };
  });
}
export function maxFor(cat, w) {
  if (cat === 'Тойхана') return w.guests * w.per_head;
  const r = calc(w).rows.find(r => ITEMS.find(i => i.k === r.k)?.cat === cat);
  return Math.max(50000, r?.sum || 0);
}
