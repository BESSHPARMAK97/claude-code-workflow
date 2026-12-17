"""Полигон: макет каталога строительных норм для испытаний парсеров и скриптов.

Только стандартная библиотека Python 3.9+. Запуск:
    python3 server.py                       # http://127.0.0.1:8000
    python3 server.py --rate-limit 5        # не больше 5 запросов/с, иначе 429
    python3 server.py --flaky 0.1           # 10% ответов — 503
    python3 server.py --slow 0.5            # задержка 0.5 с на каждый ответ

Данные вымышленные (см. data.py), к реальным нормам отношения не имеют.
"""

import argparse
import html
import json
import random
import secrets
import time
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse

from data import CATEGORIES, generate

DOCS = generate()
BY_ID = {d["id"]: d for d in DOCS}
CAT = {k: (prefix, name) for k, prefix, name in CATEGORIES}
STATUS = {"active": "Действующий", "expired": "Утратил силу", "draft": "Проект"}
PER_PAGE = 20
TEST_USER, TEST_PASS = "tester", "polygon"
SESSIONS = set()

CSS = """
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:#1f2328;background:#f6f7f9}
header{background:#24425f;color:#fff;padding:12px 24px;display:flex;gap:24px;align-items:center}
header a{color:#fff;text-decoration:none}header .logo{font-weight:700;font-size:18px}
nav.menu a{margin-right:16px;opacity:.9}
.banner{background:#fff4ce;border-bottom:1px solid #e0c060;padding:6px 24px;font-size:13px}
main{max-width:1100px;margin:0 auto;padding:20px 24px;background:#fff;min-height:70vh}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #d0d7de;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#eef1f4}.status-active{color:#1a7f37}.status-expired{color:#cf222e}.status-draft{color:#9a6700}
.pager a,.pager span{margin-right:6px}.pager .current{font-weight:700}
form.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.point{margin:6px 0}.point .num{font-weight:600;margin-right:6px}.note{font-size:13px;color:#57606a;margin-left:24px}
.amended{font-size:12px;color:#9a6700}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.card{border:1px solid #d0d7de;border-radius:6px;padding:12px}footer{text-align:center;color:#57606a;font-size:12px;padding:16px}
"""

e = html.escape


def page(title, body, logged_in=False):
    user = ('<a href="/logout">Выйти (tester)</a>' if logged_in
            else '<a href="/login">Вход</a>')
    return f"""<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} — Полигон норм</title><style>{CSS}</style></head>
<body>
<header><a class="logo" href="/">Полигон норм</a>
<nav class="menu"><a href="/catalog">Каталог</a><a href="/catalog?status=active">Действующие</a>
<a href="/spa">Каталог (JS)</a><a href="/api/docs">API</a></nav>
<div style="margin-left:auto">{user}</div></header>
<div class="banner">Учебный макет. Все документы и тексты вымышлены и не являются
нормативными требованиями.</div>
<main>{body}</main>
<footer>Полигон норм · тестовый стенд · данные синтетические</footer>
</body></html>"""


def doc_status(d):
    return f'<span class="status-{d["status"]}">{STATUS[d["status"]]}</span>'


def filter_docs(q):
    res = DOCS
    if q.get("category"):
        res = [d for d in res if d["category"] == q["category"]]
    if q.get("status"):
        res = [d for d in res if d["status"] == q["status"]]
    if q.get("q"):
        needle = q["q"].lower()
        res = [d for d in res if needle in d["code"].lower() or needle in d["title"].lower()]
    sort = q.get("sort", "code")
    if sort == "date":
        res = sorted(res, key=lambda d: d["date_start"] or "", reverse=True)
    elif sort == "views":
        res = sorted(res, key=lambda d: -d["views"])
    else:
        res = sorted(res, key=lambda d: d["code"])
    return res


def paginate(items, q):
    try:
        p = max(1, int(q.get("page", 1)))
    except ValueError:
        p = 1
    pages = max(1, (len(items) + PER_PAGE - 1) // PER_PAGE)
    p = min(p, pages)
    return items[(p - 1) * PER_PAGE: p * PER_PAGE], p, pages


def short(d):
    return {"id": d["id"], "code": d["code"], "title": d["title"],
            "category": d["category"], "status": d["status"],
            "date_start": d["date_start"], "url": f"/doc/{d['id']}"}


# ---------- HTML-страницы ----------

def render_home():
    cards = "".join(
        f'<div class="card"><a href="/catalog?category={k}"><b>{e(prefix)}</b></a>'
        f'<div>{e(name)}</div><small>{sum(d["category"] == k for d in DOCS)} документов</small></div>'
        for k, (prefix, name) in CAT.items())
    latest = sorted([d for d in DOCS if d["date_start"]], key=lambda d: d["date_start"], reverse=True)[:8]
    rows = "".join(f'<li><a href="/doc/{d["id"]}">{e(d["code"])}</a> — {e(d["title"])} '
                   f'<small>({d["date_start"]})</small></li>' for d in latest)
    return page("Главная", f"""
<h1>Каталог строительных норм</h1>
<form action="/catalog" method="get"><input name="q" placeholder="Поиск по номеру или названию" size="50">
<button>Найти</button></form>
<h2>Разделы</h2><div class="cards">{cards}</div>
<h2>Новые поступления</h2><ul>{rows}</ul>""")


def render_catalog(q, logged_in):
    items = filter_docs(q)
    chunk, p, pages = paginate(items, q)
    opt = lambda val, label, cur: (f'<option value="{val}"{" selected" if cur == val else ""}>'
                                   f'{e(label)}</option>')
    cats = opt("", "Все разделы", q.get("category", "")) + "".join(
        opt(k, prefix, q.get("category", "")) for k, (prefix, _) in CAT.items())
    sts = opt("", "Любой статус", q.get("status", "")) + "".join(
        opt(k, v, q.get("status", "")) for k, v in STATUS.items())
    sorts = "".join(opt(k, v, q.get("sort", "code")) for k, v in
                    [("code", "По номеру"), ("date", "По дате"), ("views", "По популярности")])
    rows = "".join(
        f'<tr data-id="{d["id"]}"><td><a href="/doc/{d["id"]}">{e(d["code"])}</a>'
        f'{" 🔒" if d["restricted"] else ""}</td><td>{e(d["title"])}</td>'
        f'<td>{doc_status(d)}</td><td>{d["date_start"] or "—"}</td></tr>' for d in chunk)

    def link(n, text=None):
        qq = {k: v for k, v in q.items() if v and k != "page"}
        qq["page"] = n
        return f'<a href="/catalog?{urlencode(qq)}">{text or n}</a>'
    pager = []
    if p > 1:
        pager.append(link(p - 1, "« Назад").replace("<a ", '<a rel="prev" ', 1))
    for n in range(1, pages + 1):
        if n == p:
            pager.append(f'<span class="current">{n}</span>')
        elif n in (1, pages) or abs(n - p) <= 2:
            pager.append(link(n))
        elif abs(n - p) == 3:
            pager.append("<span>…</span>")
    if p < pages:
        pager.append(link(p + 1, "Вперёд »").replace("<a ", '<a rel="next" ', 1))
    return page("Каталог", f"""
<h1>Каталог документов</h1>
<form class="filters" method="get" action="/catalog">
<input name="q" value="{e(q.get('q', ''))}" placeholder="Поиск">
<select name="category">{cats}</select><select name="status">{sts}</select>
<select name="sort">{sorts}</select><button>Показать</button></form>
<p>Найдено: <b id="total">{len(items)}</b> · страница {p} из {pages}</p>
<table class="docs"><thead><tr><th>Обозначение</th><th>Наименование</th><th>Статус</th>
<th>Дата введения</th></tr></thead><tbody>{rows}</tbody></table>
<div class="pager">{"".join(pager)}</div>""", logged_in)


def render_doc(d, logged_in):
    prefix, cat_name = CAT[d["category"]]
    meta = [("Обозначение", e(d["code"])), ("Наименование", e(d["title"])),
            ("Раздел", f'<a href="/catalog?category={d["category"]}">{e(cat_name)}</a>'),
            ("Статус", doc_status(d)),
            ("Дата введения", d["date_start"] or "—")]
    if d["date_end"]:
        meta.append(("Дата отмены", d["date_end"]))
    if d["replaced_by"]:
        r = BY_ID[d["replaced_by"]]
        meta.append(("Заменён на", f'<a href="/doc/{r["id"]}">{e(r["code"])}</a>'))
    if d["amendments"]:
        meta.append(("Изменения", "; ".join(f'Изменение № {a["num"]} от {a["date"]}'
                                            for a in d["amendments"])))
    meta_html = "".join(f"<tr><th>{k}</th><td>{v}</td></tr>" for k, v in meta)
    related = "".join(f'<li><a href="/doc/{r}">{e(BY_ID[r]["code"])}</a></li>' for r in d["related"])

    if d["restricted"] and not logged_in:
        text = ('<p class="restricted">Полный текст доступен только авторизованным '
                'пользователям. <a href="/login?next=/doc/{0}">Войти</a></p>').format(d["id"])
    else:
        toc = "".join(f'<li><a href="#s{s["num"]}">{s["num"]}. {e(s["title"])}</a></li>'
                      for s in d["sections"])
        parts = [f'<h2>Содержание</h2><ol class="toc">{toc}</ol><div class="doc-text">']
        for s in d["sections"]:
            parts.append(f'<h3 id="s{s["num"]}">{s["num"]} {e(s["title"])}</h3>')
            for pt in s["points"]:
                am = ' <span class="amended">(Измененная редакция. Изм. № 1)</span>' if pt["amended"] else ""
                parts.append(f'<p class="point" id="p{pt["num"]}"><span class="num">{pt["num"]}</span>'
                             f'{e(pt["text"])}{am}</p>')
                if pt["sub"]:
                    parts.append("<ul>" + "".join(
                        f'<li class="point" id="p{sp["num"]}"><span class="num">{sp["num"]}</span>'
                        f'{e(sp["text"])}</li>' for sp in pt["sub"]) + "</ul>")
                if pt["note"]:
                    parts.append(f'<p class="note">Примечание — {e(pt["note"])}</p>')
        if d["table"]:
            t = d["table"]
            head = "".join(f"<th>{e(h)}</th>" for h in t["head"])
            body = "".join("<tr>" + "".join(f"<td>{e(str(c))}</td>" for c in r) + "</tr>"
                           for r in t["rows"])
            parts.append(f'<table class="norm-table"><caption>Таблица {t["num"]} — {e(t["title"])}'
                         f'</caption><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>')
        parts.append("</div>")
        text = "".join(parts)
    return page(d["code"], f"""
<p><a href="/catalog">← Каталог</a></p>
<h1>{e(d["code"])} «{e(d["title"])}»</h1>
<table class="meta">{meta_html}</table>
<p><a href="/doc/{d["id"]}.txt">Текст (txt)</a> · <a href="/api/docs/{d["id"]}">JSON</a></p>
{text}
{"<h2>Связанные документы</h2><ul>" + related + "</ul>" if related else ""}""", logged_in)


def doc_txt(d):
    out = [f'{d["code"]} «{d["title"]}»', f'Статус: {STATUS[d["status"]]}', ""]
    for s in d["sections"]:
        out.append(f'{s["num"]} {s["title"]}')
        for pt in s["points"]:
            out.append(f'{pt["num"]} {pt["text"]}')
            out += [f'  {sp["num"]} {sp["text"]}' for sp in pt["sub"]]
            if pt["note"]:
                out.append(f'  Примечание — {pt["note"]}')
        out.append("")
    return "\n".join(out)


SPA = """<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>Каталог (JS) — Полигон норм</title>
<style>body{font-family:system-ui;margin:24px}li{margin:4px 0}</style></head>
<body><h1>Каталог (рендер на JavaScript)</h1>
<p>Страница пустая без JS: список подгружается из /api/docs с задержкой.</p>
<input id="q" placeholder="Поиск"> <button id="go">Найти</button>
<ul id="list"><li>Загрузка…</li></ul><button id="more" hidden>Показать ещё</button>
<script>
let page=1,q="";
async function load(reset){
  if(reset){page=1;document.getElementById('list').innerHTML='';}
  await new Promise(r=>setTimeout(r,600));
  const r=await fetch('/api/docs?'+new URLSearchParams({q,page}));
  const j=await r.json();const ul=document.getElementById('list');
  if(page===1)ul.innerHTML='';
  for(const d of j.items){const li=document.createElement('li');li.className='doc';
    li.innerHTML=`<a href="${d.url}">${d.code}</a> — ${d.title} <i>${d.status}</i>`;ul.appendChild(li);}
  document.getElementById('more').hidden=page>=j.pages;
}
document.getElementById('more').onclick=()=>{page++;load(false)};
document.getElementById('go').onclick=()=>{q=document.getElementById('q').value;load(true)};
load(true);
</script></body></html>"""

LOGIN = """<h1>Вход</h1><p>Тестовая учётная запись: <code>tester</code> / <code>polygon</code></p>
<form method="post" action="/login"><input type="hidden" name="next" value="{next}">
<p><input name="username" placeholder="Логин"></p><p><input name="password" type="password" placeholder="Пароль"></p>
<p><button>Войти</button></p>{err}</form>"""


# ---------- HTTP ----------

class Handler(BaseHTTPRequestHandler):
    opts = None
    hits = defaultdict(deque)

    def log_message(self, fmt, *args):
        print(f"{self.address_string()} {fmt % args}")

    def send(self, code, body, ctype="text/html; charset=utf-8", headers=None):
        data = body.encode("utf-8") if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def json(self, obj, code=200):
        self.send(code, json.dumps(obj, ensure_ascii=False, indent=1),
                  "application/json; charset=utf-8")

    def logged_in(self):
        for part in self.headers.get("Cookie", "").split(";"):
            k, _, v = part.strip().partition("=")
            if k == "session" and v in SESSIONS:
                return True
        return False

    def gate(self):
        """Имитация защиты сайта: лимит частоты, сбои, задержка."""
        o = self.opts
        if o.slow:
            time.sleep(o.slow)
        if o.rate_limit:
            now, dq = time.time(), self.hits[self.client_address[0]]
            while dq and now - dq[0] > 1:
                dq.popleft()
            if len(dq) >= o.rate_limit:
                self.send(429, "Too Many Requests", "text/plain; charset=utf-8", {"Retry-After": "1"})
                return False
            dq.append(now)
        if o.flaky and random.random() < o.flaky:
            self.send(503, "Service Unavailable", "text/plain; charset=utf-8")
            return False
        return True

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if not self.gate():
            return
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        path, li = u.path.rstrip("/") or "/", self.logged_in()

        if path == "/":
            return self.send(200, render_home())
        if path == "/catalog":
            return self.send(200, render_catalog(q, li))
        if path.startswith("/doc/"):
            ident = path[5:]
            txt = ident.endswith(".txt")
            d = BY_ID.get(int(ident[:-4] if txt else ident)) if (ident[:-4] if txt else ident).isdigit() else None
            if not d:
                return self.send(404, page("Не найдено", "<h1>404</h1><p>Документ не найден.</p>", li))
            if txt:
                if d["restricted"] and not li:
                    return self.send(403, "Требуется вход", "text/plain; charset=utf-8")
                return self.send(200, doc_txt(d), "text/plain; charset=utf-8")
            return self.send(200, render_doc(d, li))
        if path == "/spa":
            return self.send(200, SPA)
        if path == "/api/docs":
            items = filter_docs(q)
            chunk, p, pages = paginate(items, q)
            return self.json({"total": len(items), "page": p, "pages": pages,
                              "items": [short(d) for d in chunk]})
        if path.startswith("/api/docs/"):
            ident = path[10:]
            d = BY_ID.get(int(ident)) if ident.isdigit() else None
            if not d:
                return self.json({"error": "not found"}, 404)
            if d["restricted"] and not li:
                return self.json({"error": "auth required"}, 403)
            return self.json(d)
        if path == "/login":
            return self.send(200, page("Вход", LOGIN.format(next=e(q.get("next", "/")), err="")))
        if path == "/logout":
            return self.send(302, "", headers={"Location": "/", "Set-Cookie": "session=; Max-Age=0; Path=/"})
        if path == "/robots.txt":
            return self.send(200, "User-agent: *\nDisallow: /api/\nCrawl-delay: 1\n"
                             f"Sitemap: http://{self.headers.get('Host', 'localhost')}/sitemap.xml\n",
                             "text/plain; charset=utf-8")
        if path == "/sitemap.xml":
            host = self.headers.get("Host", "localhost")
            urls = "".join(f"<url><loc>http://{host}/doc/{d['id']}</loc></url>" for d in DOCS)
            return self.send(200, '<?xml version="1.0" encoding="UTF-8"?>'
                             f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>',
                             "application/xml; charset=utf-8")
        return self.send(404, page("Не найдено", "<h1>404</h1><p>Страница не найдена.</p>", li))

    def do_POST(self):
        if not self.gate():
            return
        if urlparse(self.path).path != "/login":
            return self.send(405, "Method Not Allowed", "text/plain; charset=utf-8")
        n = int(self.headers.get("Content-Length", 0))
        f = {k: v[0] for k, v in parse_qs(self.rfile.read(n).decode("utf-8")).items()}
        nxt = f.get("next", "/")
        if not nxt.startswith("/"):
            nxt = "/"
        if f.get("username") == TEST_USER and f.get("password") == TEST_PASS:
            sid = secrets.token_hex(16)
            SESSIONS.add(sid)
            return self.send(302, "", headers={"Location": nxt,
                                               "Set-Cookie": f"session={sid}; HttpOnly; Path=/"})
        return self.send(401, page("Вход", LOGIN.format(
            next=e(nxt), err='<p style="color:#cf222e">Неверный логин или пароль</p>')))


def main():
    ap = argparse.ArgumentParser(description="Полигон: макет каталога норм")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--rate-limit", type=int, default=0, help="макс. запросов в секунду с одного IP (0 — без лимита)")
    ap.add_argument("--flaky", type=float, default=0.0, help="доля случайных ответов 503 (0..1)")
    ap.add_argument("--slow", type=float, default=0.0, help="задержка каждого ответа, с")
    Handler.opts = ap.parse_args()
    o = Handler.opts
    srv = ThreadingHTTPServer((o.host, o.port), Handler)
    print(f"Полигон норм: http://{o.host}:{o.port}  ({len(DOCS)} документов)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
