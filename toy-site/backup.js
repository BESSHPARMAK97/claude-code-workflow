// Копия базы без остановки сайта: node backup.js /data/toy.db /data/backup
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
const [src, dir] = process.argv.slice(2);
if (!src || !dir) { console.error('Нужно: node backup.js <база> <папка>'); process.exit(1); }
mkdirSync(dir, { recursive: true });
const file = join(dir, `toy-${new Date().toISOString().replace(/[:.]/g, '-')}.db`), db = new DatabaseSync(src);
db.prepare('VACUUM INTO ?').run(file); db.close();
const old = readdirSync(dir).filter(f => /^toy-.*\.db$/.test(f)).sort().slice(0, -14); // храним 14 последних
for (const f of old) unlinkSync(join(dir, f));
console.log('Копия готова:', file);
