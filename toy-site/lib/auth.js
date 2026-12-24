import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const kdf = promisify(scrypt);

export const token = (n = 24) => randomBytes(n).toString('base64url');
export const sha = s => createHash('sha256').update(s).digest('hex');
export async function hashPass(p) {
  const salt = randomBytes(16);
  return salt.toString('hex') + ':' + (await kdf(p, salt, 32)).toString('hex');
}
export async function checkPass(p, stored) {
  const [salt, h] = (stored || '00:' + '00'.repeat(32)).split(':');
  const got = await kdf(p, Buffer.from(salt, 'hex'), 32);
  return timingSafeEqual(got, Buffer.from(h, 'hex')) && !!stored;
}
export const samePass = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
// 8 701…, +7 701…, 701… -> 7701…
export function normPhone(s) {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return /^77\d{9}$/.test(d) ? d : null;
}
// не больше max попыток за окно
export function limiter(max, ms) {
  const m = new Map();
  return key => {
    const now = Date.now();
    if (m.size > 5000) for (const [k, v] of m) if (v.until < now) m.delete(k);
    const v = m.get(key);
    if (!v || v.until < now) { m.set(key, { n: 1, until: now + ms }); return true; }
    return ++v.n <= max;
  };
}
