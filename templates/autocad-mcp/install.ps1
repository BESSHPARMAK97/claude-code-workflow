<#
.SYNOPSIS
  Устанавливает MCP-сервер для AutoCAD и регистрирует его в Claude Code.

.DESCRIPTION
  Полный AutoCAD -> autocad-mcp-pro (U-C4N/Autocad-MCP), работает через COM.
  AutoCAD LT     -> puran-water/autocad-mcp, работает через File IPC + AutoLISP.
  Редакция определяется по реестру, либо задаётся параметром -Edition.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  powershell -ExecutionPolicy Bypass -File .\install.ps1 -Edition LT
  powershell -ExecutionPolicy Bypass -File .\install.ps1 -AllowedPath "D:\Projects\CAD" -ReadOnly
#>
[CmdletBinding()]
param(
    [ValidateSet('Auto', 'Full', 'LT')]
    [string]$Edition = 'Auto',

    # Папка, с которой серверу разрешено работать (только для полного AutoCAD).
    [string]$AllowedPath = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'CAD'),

    # Только чтение чертежей, без изменений (только для полного AutoCAD).
    [switch]$ReadOnly,

    # Куда клонировать сервер для LT.
    [string]$InstallDir = (Join-Path $HOME 'mcp\autocad-mcp'),

    # Папка обмена файлами для LT.
    [string]$IpcDir = 'C:\temp',

    # Область регистрации в Claude Code: user — для всех проектов, local — только текущий.
    [ValidateSet('user', 'local', 'project')]
    [string]$Scope = 'user'
)

$ErrorActionPreference = 'Stop'
$ServerName = 'autocad'
$ProVersion = '1.8.0'

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "ОШИБКА: $msg" -ForegroundColor Red; exit 1 }

function Test-Cmd($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

function Get-AutoCADProducts {
    $roots = @(
        'HKLM:\SOFTWARE\Autodesk\AutoCAD',
        'HKLM:\SOFTWARE\Autodesk\AutoCAD LT'
    )
    foreach ($root in $roots) {
        if (-not (Test-Path $root)) { continue }
        Get-ChildItem $root -ErrorAction SilentlyContinue | ForEach-Object {
            Get-ChildItem $_.PSPath -ErrorAction SilentlyContinue | ForEach-Object {
                $p = Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue
                if ($p.ProductName) { $p.ProductName }
            }
        }
    }
}

# --- 1. Проверки -----------------------------------------------------------
Step 'Проверяю окружение'
if ($env:OS -ne 'Windows_NT') { Fail 'Скрипт рассчитан на Windows.' }
if (-not (Test-Cmd 'claude')) {
    Fail 'Не найден Claude Code (команда claude). Установите его: https://code.claude.com/docs'
}

if ($Edition -eq 'Auto') {
    $products = @(Get-AutoCADProducts | Sort-Object -Unique)
    if ($products.Count -eq 0) {
        Fail 'AutoCAD не найден в реестре. Укажите редакцию явно: -Edition Full или -Edition LT'
    }
    Write-Host ('Найдено: ' + ($products -join '; '))
    $full = $products | Where-Object { $_ -notmatch '\bLT\b' }
    if ($full) { $Edition = 'Full' } else { $Edition = 'LT' }
}
Write-Host "Редакция: $Edition"

# --- 2. uv -----------------------------------------------------------------
Step 'Проверяю uv'
if (-not (Test-Cmd 'uv')) {
    Write-Host 'uv не найден, устанавливаю (https://astral.sh/uv)...'
    powershell -NoProfile -ExecutionPolicy ByPass -Command 'irm https://astral.sh/uv/install.ps1 | iex'
    $env:Path = "$HOME\.local\bin;$env:Path"
    if (-not (Test-Cmd 'uv')) { Fail 'uv не установился. Перезапустите PowerShell и запустите скрипт снова.' }
}
uv --version

# Убираем старую регистрацию, если она есть.
claude mcp remove $ServerName --scope $Scope 2>$null | Out-Null

# --- 3. Установка ----------------------------------------------------------
if ($Edition -eq 'Full') {
    Step "Регистрирую autocad-mcp-pro $ProVersion (COM)"
    New-Item -ItemType Directory -Force -Path $AllowedPath | Out-Null

    $envArgs = @(
        '-e', 'AUTOCAD_MCP_BACKEND=auto',
        '-e', "ALLOWED_PATHS=$AllowedPath",
        '-e', 'TOOL_DENYLIST=system_run_command,system_run_lisp',
        '-e', 'DISCOVERY_MODE=search'
    )
    if ($ReadOnly) { $envArgs += @('-e', 'READ_ONLY=true') }

    claude mcp add --scope $Scope @envArgs $ServerName -- `
        uvx --from "autocad-mcp-pro[com,pdf,office]==$ProVersion" autocad-mcp
    if ($LASTEXITCODE -ne 0) { Fail 'claude mcp add завершился с ошибкой.' }

    Write-Host "`nРазрешённая папка: $AllowedPath"
    Write-Host 'Произвольные команды и LISP отключены (TOOL_DENYLIST).'
}
else {
    Step 'Устанавливаю puran-water/autocad-mcp (AutoCAD LT, File IPC)'
    if (-not (Test-Cmd 'git')) { Fail 'Нужен git: https://git-scm.com/download/win' }

    if (Test-Path (Join-Path $InstallDir '.git')) {
        git -C $InstallDir pull --ff-only
    } else {
        New-Item -ItemType Directory -Force -Path (Split-Path $InstallDir) | Out-Null
        git clone https://github.com/puran-water/autocad-mcp.git $InstallDir
    }
    Push-Location $InstallDir
    try { uv sync } finally { Pop-Location }

    $python = Join-Path $InstallDir '.venv\Scripts\python.exe'
    if (-not (Test-Path $python)) { Fail "Не найден $python после uv sync." }

    New-Item -ItemType Directory -Force -Path $IpcDir | Out-Null

    Step 'Регистрирую сервер в Claude Code'
    claude mcp add --scope $Scope `
        -e AUTOCAD_MCP_BACKEND=file_ipc `
        -e "AUTOCAD_MCP_IPC_DIR=$IpcDir" `
        $ServerName -- $python -m autocad_mcp
    if ($LASTEXITCODE -ne 0) { Fail 'claude mcp add завершился с ошибкой.' }

    $lsp = Get-ChildItem $InstallDir -Recurse -Filter 'mcp_dispatch.lsp' -ErrorAction SilentlyContinue |
        Select-Object -First 1
    Write-Host "`nОСТАЛСЯ ОДИН ШАГ ВРУЧНУЮ — загрузить диспетчер в AutoCAD LT:" -ForegroundColor Yellow
    if ($lsp) { Write-Host "  Файл: $($lsp.FullName)" }
    Write-Host '  AutoCAD LT -> команда APPLOAD -> выберите файл -> Load.'
    Write-Host '  Чтобы грузился всегда: в том же окне Startup Suite -> Contents -> Add.'
    Write-Host '  ВНИМАНИЕ: этот сервер умеет выполнять любой AutoLISP. Работайте на копиях чертежей.'
}

# --- 4. Проверка -----------------------------------------------------------
Step 'Проверяю регистрацию'
claude mcp get $ServerName

Write-Host "`nГотово. Откройте AutoCAD, запустите claude и проверьте: /mcp" -ForegroundColor Green
