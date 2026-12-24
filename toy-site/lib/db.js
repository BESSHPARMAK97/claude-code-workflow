import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, role TEXT NOT NULL CHECK(role IN('couple','vendor')),
  phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pass TEXT NOT NULL,
  tg_chat TEXT, tg_code TEXT UNIQUE, created TEXT NOT NULL DEFAULT(datetime('now')));
CREATE TABLE IF NOT EXISTS sessions(
  hash TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  admin INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS weddings(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE, groom TEXT NOT NULL, bride TEXT NOT NULL,
  date TEXT NOT NULL, approx INTEGER NOT NULL DEFAULT 1, format TEXT NOT NULL, guests INTEGER NOT NULL,
  per_head INTEGER NOT NULL, budget TEXT NOT NULL DEFAULT '{}', time TEXT NOT NULL DEFAULT '18:00',
  hosts TEXT NOT NULL DEFAULT '', venue TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '',
  map TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'both', style TEXT NOT NULL DEFAULT 'barqyt', opening TEXT NOT NULL DEFAULT 'yurt');
CREATE TABLE IF NOT EXISTS vendors(
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, category TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', price_from INTEGER NOT NULL DEFAULT 0,
  capacity INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','ok','blocked')));
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  category TEXT NOT NULL, max INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN('open','done','closed')),
  created TEXT NOT NULL DEFAULT(datetime('now')), UNIQUE(wedding_id,category));
CREATE TABLE IF NOT EXISTS offers(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  vendor_id INTEGER NOT NULL REFERENCES vendors(user_id) ON DELETE CASCADE,
  price INTEGER NOT NULL, msg TEXT NOT NULL DEFAULT '', ask INTEGER,
  stale INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN('new','won','lost','hidden','withdrawn')),
  updated TEXT NOT NULL DEFAULT(datetime('now')), UNIQUE(order_id,vendor_id));
CREATE TABLE IF NOT EXISTS guests(
  id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 1,
  answer TEXT CHECK(answer IN('yes','no')), coming INTEGER NOT NULL DEFAULT 0, answered TEXT);
CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL, tab TEXT NOT NULL DEFAULT '', seen INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL DEFAULT(datetime('now')));
CREATE INDEX IF NOT EXISTS i_orders ON orders(category,status);
CREATE INDEX IF NOT EXISTS i_offers ON offers(vendor_id);
CREATE INDEX IF NOT EXISTS i_guests ON guests(wedding_id);
CREATE INDEX IF NOT EXISTS i_events ON events(user_id,seen);
`;

export function openDb(path) {
  const raw = new DatabaseSync(path);
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  raw.exec(SCHEMA);
  // базы, созданные до появления анимаций открытия
  if (!raw.prepare('PRAGMA table_info(weddings)').all().some(c => c.name === 'opening')) raw.exec("ALTER TABLE weddings ADD COLUMN opening TEXT NOT NULL DEFAULT 'yurt'");
  const cache = new Map();
  const st = sql => cache.get(sql) || (cache.set(sql, raw.prepare(sql)), cache.get(sql));
  return {
    raw,
    get: (sql, ...a) => st(sql).get(...a),
    all: (sql, ...a) => st(sql).all(...a),
    run: (sql, ...a) => st(sql).run(...a),
    // node:sqlite синхронный, поэтому транзакция не пересекается с другими запросами
    tx(fn) {
      raw.exec('BEGIN IMMEDIATE');
      try { const r = fn(); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
    close: () => raw.close(),
  };
}
