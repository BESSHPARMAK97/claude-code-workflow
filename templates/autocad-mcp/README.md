# MCP-сервер для AutoCAD (локальная установка)

Даёт Claude Code доступ к запущенному AutoCAD: черчение, чтение и правка
чертежей, подсчёт объёмов, пакетная обработка DWG.

Скрипт `install.ps1` сам определяет редакцию AutoCAD и ставит подходящий сервер:

| Редакция | Сервер | Как работает |
|---|---|---|
| Полный AutoCAD (2026+) | [U-C4N/Autocad-MCP](https://github.com/U-C4N/Autocad-MCP) (`autocad-mcp-pro`) | COM API |
| AutoCAD LT (2024+) | [puran-water/autocad-mcp](https://github.com/puran-water/autocad-mcp) | File IPC + AutoLISP |

## Требования
- Windows 10/11, установленный AutoCAD или AutoCAD LT.
- [Claude Code](https://code.claude.com/docs) (команда `claude` в PowerShell).
- `git` — только для LT. `uv` скрипт поставит сам.

## Установка

В PowerShell, в папке с этим файлом:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Параметры:

| Параметр | По умолчанию | Назначение |
|---|---|---|
| `-Edition Full\|LT` | `Auto` | Задать редакцию вручную |
| `-AllowedPath` | `Документы\CAD` | Папка, где серверу разрешено открывать/сохранять файлы (Full) |
| `-ReadOnly` | выкл. | Только чтение чертежей (Full) |
| `-Scope user\|local\|project` | `user` | Где зарегистрировать сервер в Claude Code |

**Для LT** после скрипта нужен один ручной шаг: в AutoCAD LT выполнить
`APPLOAD`, загрузить `mcp_dispatch.lsp` (путь скрипт выведет) и добавить его
в Startup Suite.

## Проверка

1. Откройте AutoCAD и любой чертёж.
2. Запустите `claude`, введите `/mcp` — сервер `autocad` должен быть `connected`.
3. Попросите: «Покажи список слоёв в текущем чертеже».

## Безопасность
- Оба сервера сторонние (open source, MIT), не от Autodesk.
- Для полного AutoCAD скрипт отключает выполнение произвольных команд и LISP
  (`TOOL_DENYLIST`) и ограничивает доступ папкой `-AllowedPath`.
- Сервер для LT умеет выполнять любой AutoLISP и ограничений не имеет —
  работайте на копиях чертежей.

## Удаление

```powershell
claude mcp remove autocad --scope user
```
