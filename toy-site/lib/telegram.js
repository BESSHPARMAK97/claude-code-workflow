// Уведомления в Telegram. Без TG_TOKEN модуль молчит, и остаются уведомления в кабинете.
export function telegram({ db, token, bot, api = 'https://api.telegram.org', log = console.error }) {
  if (!token) return { on: false, link: () => null, send() {}, stop() {} };
  const call = (method, body, ms = 10000) => fetch(`${api}/bot${token}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms),
  }).then(r => r.json());
  const say = (chat_id, text) => call('sendMessage', { chat_id, text }).catch(() => log('telegram: сообщение не ушло'));
  let run = true, offset = 0;
  (async () => {
    while (run) {
      try {
        const r = await call('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] }, 35000);
        if (!r.ok) throw new Error('ответ с ошибкой');
        for (const u of r.result || []) {
          offset = u.update_id + 1;
          const m = u.message, code = /^\/start (\S+)$/.exec(m?.text || '')?.[1];
          if (!code) continue;
          const ok = db.run('UPDATE users SET tg_chat=?, tg_code=NULL WHERE tg_code=?', String(m.chat.id), code).changes;
          await say(m.chat.id, ok ? 'Готово. Сюда будут приходить уведомления с сайта.' : 'Ссылка устарела. Откройте кабинет и подключите Telegram ещё раз.');
        }
      } catch { if (run) { log('telegram: нет связи, повтор через 5 секунд'); await new Promise(r => setTimeout(r, 5000).unref()); } }
    }
  })();
  return { on: true, link: code => `https://t.me/${bot}?start=${code}`, send: say, stop() { run = false; } };
}
