"""Генератор тестовых данных для полигона: вымышленный каталог строительных норм.

Все документы, номера и тексты синтетические. Генерация детерминированная
(фиксированный seed), поэтому при каждом запуске каталог одинаковый —
удобно сравнивать результаты парсера с эталоном (см. export_json).
"""

import json
import random
from datetime import date, timedelta

SEED = 20261217

CATEGORIES = [
    ("sn", "СН РК", "Строительные нормы"),
    ("sp", "СП РК", "Своды правил"),
    ("msn", "МСН", "Межгосударственные строительные нормы"),
    ("gost", "ГОСТ", "Межгосударственные стандарты"),
    ("posob", "Пособие", "Пособия и методические рекомендации"),
    ("npa", "НПА", "Законы, приказы, правила"),
]

TOPICS = [
    ("1.03", "Организация строительного производства"),
    ("2.02", "Пожарная безопасность зданий и сооружений"),
    ("2.03", "Строительство в сейсмических районах"),
    ("2.04", "Тепловая защита зданий"),
    ("2.04", "Естественное и искусственное освещение"),
    ("3.01", "Планировка и застройка населённых пунктов"),
    ("3.02", "Жилые здания"),
    ("3.02", "Автостоянки"),
    ("3.06", "Доступность зданий для маломобильных групп населения"),
    ("4.01", "Внутренний водопровод и канализация"),
    ("4.02", "Отопление, вентиляция и кондиционирование"),
    ("4.04", "Электроснабжение зданий"),
    ("5.01", "Основания зданий и сооружений"),
    ("5.03", "Бетонные и железобетонные конструкции"),
    ("5.04", "Стальные конструкции"),
    ("2.04", "Защита от шума"),
    ("3.01", "Благоустройство территорий"),
    ("1.03", "Охрана труда в строительстве"),
    ("5.01", "Земляные сооружения"),
    ("2.04", "Кровли"),
]

SUBJECTS = [
    "здания", "помещения", "лестничные клетки", "эвакуационные выходы",
    "строительные площадки", "временные дороги", "грузоподъёмные краны",
    "ограждения котлованов", "наружные стены", "перекрытия", "фундаменты",
    "вентиляционные системы", "сети водоснабжения", "кабельные линии",
    "площадки складирования", "бытовые помещения",
]

ACTORS = ["заказчик", "генеральный подрядчик", "проектировщик",
          "технический надзор", "авторский надзор", "подрядчик"]

TEMPLATES = [
    "При высоте здания более {h} м {subj} следует проектировать с учётом "
    "требований раздела {ref}.",
    "В районах сейсмичностью {s} баллов и более {subj} должны иметь "
    "антисейсмические мероприятия согласно таблице {tab}.",
    "Расстояние от {subj} до границы участка должно быть не менее {d} м.",
    "При температуре наружного воздуха ниже минус {t} °C работы по устройству "
    "{subj_gen} допускается выполнять только по специальному проекту.",
    "{actor_cap} обязан обеспечить контроль качества устройства {subj_gen} "
    "до начала последующих работ.",
    "Ширина {subj_gen} в свету должна быть не менее {w} м, а высота — "
    "не менее {hh} м.",
    "Для зданий класса функциональной пожарной опасности Ф{f} {subj} "
    "допускается не предусматривать при площади этажа до {a} м².",
    "Нагрузка на {subj} не должна превышать {kn} кН/м², указанных в проекте.",
    "Результаты освидетельствования {subj_gen} оформляют актом скрытых работ "
    "по форме приложения {app}.",
    "При работе {crane} в зоне действия линий электропередачи {actor} "
    "оформляет наряд-допуск.",
]

GENITIVE = {
    "здания": "зданий", "помещения": "помещений",
    "лестничные клетки": "лестничных клеток",
    "эвакуационные выходы": "эвакуационных выходов",
    "строительные площадки": "строительных площадок",
    "временные дороги": "временных дорог",
    "грузоподъёмные краны": "грузоподъёмных кранов",
    "ограждения котлованов": "ограждений котлованов",
    "наружные стены": "наружных стен", "перекрытия": "перекрытий",
    "фундаменты": "фундаментов",
    "вентиляционные системы": "вентиляционных систем",
    "сети водоснабжения": "сетей водоснабжения",
    "кабельные линии": "кабельных линий",
    "площадки складирования": "площадок складирования",
    "бытовые помещения": "бытовых помещений",
}

SECTION_TITLES = [
    "Область применения", "Нормативные ссылки", "Термины и определения",
    "Общие положения", "Требования к проектированию",
    "Требования к производству работ", "Контроль качества",
    "Требования безопасности", "Приёмка работ",
]


def _sentence(rng, ref_sections):
    subj = rng.choice(SUBJECTS)
    actor = rng.choice(ACTORS)
    return rng.choice(TEMPLATES).format(
        h=rng.choice([15, 28, 50, 75, 100]),
        s=rng.choice([7, 8, 9]),
        d=rng.choice([3, 5, 6, 10, 15, 25]),
        t=rng.choice([5, 10, 15, 20, 25]),
        w=rng.choice([0.9, 1.0, 1.2, 1.35, 1.5, 2.0]),
        hh=rng.choice([1.9, 2.0, 2.2, 2.5]),
        f=rng.choice(["1.3", "1.4", "2.1", "3.1", "4.3", "5.1"]),
        a=rng.choice([150, 300, 500, 800, 1200]),
        kn=rng.choice([1.5, 2.0, 3.0, 4.0, 5.0]),
        app=rng.choice(list("АБВГДЕ")),
        tab=rng.randint(1, 6),
        ref=rng.choice(ref_sections),
        crane=rng.choice(["кранов", "подъёмников", "экскаваторов"]),
        subj=subj, subj_gen=GENITIVE[subj],
        actor=actor, actor_cap=actor[0].upper() + actor[1:],
    )


def _make_body(rng, amended_points):
    """Разделы → пункты → подпункты. Некоторые пункты — с примечаниями,
    некоторые изменены поправкой (маркер «(Измененная редакция)»)."""
    n_sections = rng.randint(5, 9)
    titles = SECTION_TITLES[:3] + rng.sample(SECTION_TITLES[3:], n_sections - 3)
    sections = []
    for si, title in enumerate(titles, start=1):
        points = []
        if si <= 3:  # служебные разделы: короткие
            points.append({"num": f"{si}.1", "text": f"Настоящий раздел содержит "
                           f"{title.lower()} (тестовый текст).", "sub": [],
                           "note": None, "amended": False})
        else:
            for pi in range(1, rng.randint(3, 8) + 1):
                num = f"{si}.{pi}"
                sub = []
                if rng.random() < 0.25:
                    sub = [{"num": f"{num}.{k}", "text": _sentence(rng, ["4", "5", "6"])}
                           for k in range(1, rng.randint(2, 4) + 1)]
                note = None
                if rng.random() < 0.15:
                    note = "Требование не распространяется на временные " \
                           "здания со сроком эксплуатации менее 1 года."
                amended = rng.random() < amended_points
                points.append({"num": num, "text": _sentence(rng, ["4", "5", "6"]),
                               "sub": sub, "note": note, "amended": amended})
        sections.append({"num": str(si), "title": title, "points": points})
    return sections


def _make_table(rng):
    rows = [[f"{lo}–{lo + step}", rng.choice([3, 4, 5, 6, 8]),
             rng.choice(["допускается", "не допускается", "по расчёту"])]
            for lo, step in [(0, 10), (10, 18), (28, 22), (50, 25), (75, 25)]]
    return {"num": 1, "title": "Минимальные расстояния в зависимости от высоты",
            "head": ["Высота здания, м", "Расстояние, м", "Совмещение"],
            "rows": rows}


def generate(n_docs=180):
    rng = random.Random(SEED)
    docs = []
    used_codes = set()
    for i in range(1, n_docs + 1):
        cat_key, prefix, _ = rng.choice(CATEGORIES)
        topic_code, topic = rng.choice(TOPICS)
        year = rng.randint(2008, 2026)
        while True:
            if cat_key == "gost":
                code = f"ГОСТ {rng.randint(10000, 34999)}-{year}"
            elif cat_key == "npa":
                code = f"Приказ № {rng.randint(10, 999)}-НҚ от {year}"
            elif cat_key == "posob":
                code = f"Пособие к СП РК {topic_code}-{rng.randint(1, 120):02d}-{year}"
            else:
                code = f"{prefix} {topic_code}-{rng.randint(1, 120):02d}-{year}"
            if code not in used_codes:
                used_codes.add(code)
                break
        status = rng.choices(["active", "expired", "draft"], [70, 22, 8])[0]
        start = date(year, 1, 1) + timedelta(days=rng.randint(0, 364))
        amendments = []
        if status == "active" and rng.random() < 0.35:
            for k in range(1, rng.randint(1, 3) + 1):
                ay = min(2026, year + k * rng.randint(1, 3))
                amendments.append({"num": k, "date": date(ay, rng.randint(1, 12),
                                                          rng.randint(1, 28)).isoformat()})
        docs.append({
            "id": i,
            "code": code,
            "category": cat_key,
            "title": topic if rng.random() < 0.6 else
                     f"{topic}. {rng.choice(['Общие требования', 'Правила проектирования', 'Правила производства работ', 'Методы контроля'])}",
            "status": status,
            "date_start": start.isoformat() if status != "draft" else None,
            "date_end": None,
            "replaced_by": None,
            "restricted": rng.random() < 0.08,   # только для авторизованных
            "amendments": amendments,
            "sections": _make_body(rng, 0.2 if amendments else 0.0),
            "table": _make_table(rng) if rng.random() < 0.4 else None,
            "related": [],
            "views": rng.randint(0, 25000),
        })
    # связи: утратившие силу заменены действующими той же темы
    active = [d for d in docs if d["status"] == "active"]
    for d in docs:
        if d["status"] == "expired":
            repl = rng.choice(active)
            d["replaced_by"] = repl["id"]
            d["date_end"] = repl["date_start"]
        d["related"] = sorted({rng.choice(docs)["id"] for _ in range(rng.randint(0, 4))}
                              - {d["id"]})
    return docs


def export_json(path="expected.json"):
    """Эталон для сверки результатов парсера."""
    with open(path, "w", encoding="utf-8") as f:
        json.dump(generate(), f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    export_json()
    print("Эталон записан в expected.json")
