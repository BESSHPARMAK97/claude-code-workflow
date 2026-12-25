import test from 'node:test';
import assert from 'node:assert/strict';
import { calc, compare, maxFor, uzatuGuests } from '../public/budget.js';
const w = { format: 'single', guests: 200, per_head: 20000, budget: {} };

test('сравнение и бюджет считают одинаково', () => {
  for (const x of compare(w)) assert.equal(x.total, calc({ ...w, format: x.format, guests: x.guests }).total);
});
test('два тоя: второй зал и вторая программа', () => {
  const c = calc({ ...w, format: 'classic' }), r = k => c.rows.find(x => x.k === k).sum;
  assert.equal(r('uzatu'), uzatuGuests(200) * 20000);
  assert.equal(r('uzprog'), r('tamada') + r('photo') + r('artists'));
});
test('своя сумма и цена подрядчика заменяют прикидку', () => {
  assert.equal(calc({ ...w, budget: { cake: 0 } }).rows.find(r => r.k === 'cake').sum, 0);
  const c = calc({ ...w, budget: { tamada: 900000 } }, { 'Тамада': 450000, 'Тойхана': 3000000 });
  assert.equal(c.rows.find(r => r.k === 'tamada').sum, 450000);
  assert.equal(c.rows[0].sum, 3000000);
});
test('потолок для заявки не бывает нулевым', () => assert.ok(maxFor('Тамада', { ...w, format: 'meet' }) > 0));
