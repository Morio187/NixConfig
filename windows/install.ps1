#Requires -Version 7
# crema for Windows: puts this repo's Windows config in place. Safe to run again.
#   pwsh -File windows\install.ps1              # every part
#   pwsh -File windows\install.ps1 -Part shell  # one or more parts
# Config stays in the repo; Windows points at it (profile dot-source, env vars, generated files),
# the way home-manager links dotfiles/ on NixOS.
param([string[]]$Part = @('packages', 'fonts', 'shell', 'wm', 'cursors', 'theme', 'bar', 'apps'))
$Part = $Part -split ',' # pwsh -File passes "a,b" as one string

$ErrorActionPreference = 'Stop'
$Repo = Split-Path $PSScriptRoot
$Win = $PSScriptRoot

function Say($msg) { Write-Host "crema: $msg" -ForegroundColor DarkYellow }

# Startup-folder shortcut, so $exe starts at sign-in
function Add-CremaStartup($name, $exe, $arguments = '') {
    $lnk = "$([Environment]::GetFolderPath('Startup'))\$name.lnk"
    $sc = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
    $sc.TargetPath = $exe; $sc.Arguments = $arguments; $sc.WorkingDirectory = Split-Path $exe
    $sc.Save()
    Say "autostart -> $lnk"
}

# Python with PySide6, for the cursor build and crema-win: %LOCALAPPDATA%\crema\venv
function Get-CremaPython {
    $py = "$env:LOCALAPPDATA\crema\venv\Scripts\python.exe"
    if (-not (Test-Path $py)) {
        Say 'creating the crema Python venv (PySide6)'
        & py -3 -m venv "$env:LOCALAPPDATA\crema\venv"
        & $py -m pip install --quiet PySide6 pycaw psutil winrt-runtime winrt-Windows.Foundation `
            winrt-Windows.Foundation.Collections winrt-Windows.Media.Control winrt-Windows.Storage.Streams `
            winrt-Windows.Devices.Radios winrt-Windows.Devices.Enumeration winrt-Windows.Devices.Bluetooth `
            winrt-Windows.Devices.WiFi winrt-Windows.Networking.Connectivity winrt-Windows.Security.Credentials `
            winrt-Windows.UI.Notifications winrt-Windows.Data.Xml.Dom
    }
    $py
}

# caelestia scheme file -> @{ name = 'rrggbb' }
function Read-CremaScheme($mode) {
    $file = if ($mode -eq 'latte') { 'coffee\latte\light.txt' } else { 'coffee\espresso\dark.txt' }
    $s = @{}
    foreach ($l in Get-Content "$Repo\caelestia-schemes\$file") { $k, $v = $l -split ' ', 2; if ($v) { $s[$k] = $v.Trim() } }
    $s
}

# caelestia template ({{ key.hex }}, {{ key.red }} ...) filled from a scheme
function Format-CremaTemplate($text, $c) {
    [regex]::Replace($text, '\{\{ (\w+)\.(hex|red|green|blue) \}\}', {
            param($m)
            $v = $c[$m.Groups[1].Value]
            switch ($m.Groups[2].Value) {
                'hex' { $v }
                'red' { [Convert]::ToInt32($v.Substring(0, 2), 16) }
                'green' { [Convert]::ToInt32($v.Substring(2, 2), 16) }
                'blue' { [Convert]::ToInt32($v.Substring(4, 2), 16) }
            }
        })
}

# --- packages -------------------------------------------------------------------------------
if ('packages' -in $Part) {
    $ids = 'Microsoft.PowerShell', 'Starship.Starship', 'ajeetdsouza.zoxide', 'eza-community.eza',
           'Fastfetch-cli.Fastfetch', 'JesseDuffield.lazygit', 'direnv.direnv', 'DEVCOM.JetBrainsMonoNerdFont',
           'glzr-io.glazewm', 'ArminOsaj.AutoDarkMode', 'Python.Python.3.14',
           'Microsoft.VisualStudioCode', 'Mozilla.Firefox', 'Google.Chrome'
    foreach ($id in $ids) {
        winget list --id $id -e --disable-interactivity *> $null
        if ($LASTEXITCODE -ne 0) {
            Say "installing $id"
            winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements --disable-interactivity
        }
    }
}

# --- fonts: Besley (display), Literata (UI), Material Symbols Rounded (glyphs) -------------
if ('fonts' -in $Part) {
    $fontDir = "$env:LOCALAPPDATA\Microsoft\Windows\Fonts"
    $reg = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
    New-Item -ItemType Directory -Force $fontDir | Out-Null
    $gh = 'https://github.com/google'
    $fonts = [ordered]@{
        'Besley.ttf'                 = @('Besley (TrueType)', "$gh/fonts/raw/main/ofl/besley/Besley%5Bwght%5D.ttf")
        'Besley-Italic.ttf'          = @('Besley Italic (TrueType)', "$gh/fonts/raw/main/ofl/besley/Besley-Italic%5Bwght%5D.ttf")
        'Literata.ttf'               = @('Literata (TrueType)', "$gh/fonts/raw/main/ofl/literata/Literata%5Bopsz,wght%5D.ttf")
        'Literata-Italic.ttf'        = @('Literata Italic (TrueType)', "$gh/fonts/raw/main/ofl/literata/Literata-Italic%5Bopsz,wght%5D.ttf")
        'MaterialSymbolsRounded.ttf' = @('Material Symbols Rounded (TrueType)', "$gh/material-design-icons/raw/master/variablefont/MaterialSymbolsRounded%5BFILL,GRAD,opsz,wght%5D.ttf")
    }
    $ProgressPreference = 'SilentlyContinue'
    foreach ($f in $fonts.Keys) {
        $dest = "$fontDir\$f"
        if (-not (Test-Path $dest)) {
            Say "font $f"
            Invoke-WebRequest $fonts[$f][1] -OutFile $dest -UseBasicParsing
        }
        Set-ItemProperty $reg -Name $fonts[$f][0] -Value $dest
    }
}

# --- shell: PowerShell profile, Windows Terminal ---------------------------------------------
if ('shell' -in $Part) {
    # pwsh profile dot-sources the repo's profile
    $docs = [Environment]::GetFolderPath('MyDocuments')
    $prof = "$docs\PowerShell\Microsoft.PowerShell_profile.ps1"
    $line = ". `"$Win\powershell\profile.ps1`" # crema"
    New-Item -ItemType Directory -Force (Split-Path $prof) | Out-Null
    $old = if (Test-Path $prof) { @(Get-Content $prof | Where-Object { $_ -notmatch '# crema$' }) } else { @() }
    Set-Content $prof -Value (@($line) + $old) -Encoding utf8
    Say "profile -> $prof"

    # Windows Terminal: Crema Latte / Crema Espresso schemes, picked by the Windows theme
    $wt = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
    if (Test-Path $wt) {
        if (-not (Test-Path "$wt.crema-backup")) { Copy-Item $wt "$wt.crema-backup" } # the pre-crema original
        $s = Get-Content $wt -Raw | ConvertFrom-Json -AsHashtable
        $names = 'black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'
        $schemes = foreach ($mode in 'latte', 'espresso') {
            $c = Read-CremaScheme $mode
            $sc = [ordered]@{
                name                = "Crema $((Get-Culture).TextInfo.ToTitleCase($mode))"
                background          = "#$($c.surface)"
                foreground          = "#$($c.onSurface)"
                cursorColor         = "#$($c.primary)"
                selectionBackground = "#$($c.primaryContainer)"
            }
            for ($i = 0; $i -lt 8; $i++) {
                $sc[$names[$i]] = "#$($c["term$i"])"
                $sc["bright$((Get-Culture).TextInfo.ToTitleCase($names[$i]))"] = "#$($c["term$($i + 8)"])"
            }
            $sc
        }
        $s.schemes = @(@($s.schemes | Where-Object { $_.name -notlike 'Crema *' }) + $schemes)
        $s.themes = @(@($s.themes | Where-Object { $_.name -ne 'crema' }) + [ordered]@{
                name   = 'crema'
                window = @{ applicationTheme = 'system'; useMica = $false }
                tabRow = @{ background = 'terminalBackground'; unfocusedBackground = 'terminalBackground' }
                tab    = @{ background = 'terminalBackground'; unfocusedBackground = 'terminalBackground'; showCloseButton = 'hover' }
            })
        $s.theme = 'crema'
        if (-not $s.profiles.defaults) { $s.profiles.defaults = @{} }
        $d = $s.profiles.defaults
        $d.colorScheme = @{ light = 'Crema Latte'; dark = 'Crema Espresso' }
        $d.font = @{ face = 'JetBrainsMono Nerd Font'; size = 12 }
        $d.padding = '25'
        $d.opacity = 95
        $d.useAcrylic = $true
        $d.cursorShape = 'bar'
        # The profile Terminal generates for PowerShell 7 on its next start, if it isn't listed yet
        if (Get-Command pwsh -ErrorAction SilentlyContinue) { $s.defaultProfile = '{574e775e-4f2a-5b96-ac1e-a2962a402336}' }
        $s | ConvertTo-Json -Depth 32 | Set-Content $wt -Encoding utf8
        Say 'Windows Terminal: crema schemes and defaults set (backup: settings.json.crema-backup)'
    } else { Say 'Windows Terminal settings not found: open Terminal once, then run -Part shell again' }
}

# --- wm: GlazeWM, config generated from windows/glazewm/config.yaml ------------------------
if ('wm' -in $Part) {
    & "$Win\theme\apply.ps1"
    $glaze = "$env:ProgramFiles\glzr.io\GlazeWM\glazewm.exe"
    Add-CremaStartup 'GlazeWM' $glaze
    if (-not (Get-Process glazewm -ErrorAction SilentlyContinue)) { Start-Process $glaze; Say 'GlazeWM started (Win+Shift+P pauses it)' }
}

# --- cursors: cursors-crema drawn as .cur/.ani; theme\apply.ps1 puts on the one for the mode -
if ('cursors' -in $Part) {
    & (Get-CremaPython) "$Win\cursors\build.py" "$env:LOCALAPPDATA\crema\cursors"
    & "$Win\theme\apply.ps1"
}

# --- theme: Auto Dark Mode flips the Windows theme at 07:00 / 19:00 and runs theme\apply.ps1 -
if ('theme' -in $Part) {
    $adm = "$env:APPDATA\AutoDarkMode"
    $svc = "$env:LOCALAPPDATA\Programs\AutoDarkMode\adm-app\core\AutoDarkModeSvc.exe"
    if (-not (Test-Path "$adm\config.yaml")) { Start-Process $svc; Start-Sleep 3 } # first start writes the defaults
    Get-Process AutoDarkModeSvc -ErrorAction SilentlyContinue | Stop-Process
    $cfg = Get-Content "$adm\config.yaml" -Raw
    $cfg = $cfg -replace '(?m)^AutoThemeSwitchingEnabled: \w+', 'AutoThemeSwitchingEnabled: true'
    $cfg = $cfg -replace '(?m)^(Sunrise: [\d-]+T)[\d:.]+', '${1}07:00:00.0000000'
    $cfg = $cfg -replace '(?m)^(Sunset: [\d-]+T)[\d:.]+', '${1}19:00:00.0000000'
    Set-Content "$adm\config.yaml" $cfg -Encoding utf8 -NoNewline
    $pwsh = (Get-Command pwsh).Source
    Set-Content "$adm\scripts.yaml" -Encoding utf8 -Value @"
Enabled: true
Component:
  Scripts:
  - Name: crema
    Command: $pwsh
    WorkingDirectory: $Win
    ArgsLight: [-NoProfile, -NonInteractive, -WindowStyle, Hidden, -File, $Win\theme\apply.ps1, -Mode, latte]
    ArgsDark: [-NoProfile, -NonInteractive, -WindowStyle, Hidden, -File, $Win\theme\apply.ps1, -Mode, espresso]
    AllowedSources: [Any]
    TimeoutMillis: 30000
"@
    Add-CremaStartup 'AutoDarkMode' $svc
    Start-Process $svc
    Say 'Auto Dark Mode: latte 07:00, espresso 19:00, runs theme\apply.ps1 after each switch'
}

# --- bar: crema-win, the glass islands (PySide6 + the crema QML), started at sign-in ---------
if ('bar' -in $Part) {
    $pyw = Join-Path (Split-Path (Get-CremaPython)) 'pythonw.exe'
    # The power button does nothing, as logind's HandlePowerKey=ignore on NixOS; Win+Esc opens the power menu.
    # Windows tells apps nothing of a press on "Do nothing", and "Turn off display" is Modern Standby with a lock,
    # so the button cannot open crema's menu the way XF86PowerOff does under Hyprland.
    foreach ($v in '/setacvalueindex', '/setdcvalueindex') { powercfg $v SCHEME_CURRENT SUB_BUTTONS PBUTTONACTION 0 }
    powercfg /setactive SCHEME_CURRENT
    # No "Learn about this picture" icon on the desktop: the Spotlight wallpaper stays, its info icon goes
    $icons = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\HideDesktopIcons\NewStartPanel'
    if (-not (Test-Path $icons)) { New-Item $icons -Force | Out-Null }  # only when missing: -Force empties a key
    Set-ItemProperty $icons '{2cc5ca98-6485-489a-920e-b3e88a6ccce3}' 1 -Type DWord
    Add-CremaStartup 'crema-win' $pyw "`"$Win\crema-win\main.py`""
    Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*crema-win\main.py*' } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
    Start-Process $pyw "`"$Win\crema-win\main.py`""
    Say 'crema-win started'
}

# --- apps: VS Code, Firefox, Chrome -----------------------------------------------------------
if ('apps' -in $Part) {
    # VS Code: the vscode-crema themes, picked by the Windows theme
    $code = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\bin\code.cmd"
    if (Test-Path $code) {
        $vsix = "$env:LOCALAPPDATA\crema\crema.vsix"
        & (Get-CremaPython) "$Repo\vscode-crema\build.py" $vsix
        & $code --install-extension $vsix --force | Out-Null
        $user = "$env:APPDATA\Code\User"
        New-Item -ItemType Directory -Force $user | Out-Null
        $s = if (Test-Path "$user\settings.json") { Get-Content "$user\settings.json" -Raw | ConvertFrom-Json -AsHashtable } else { @{} }
        $s['window.autoDetectColorScheme'] = $true
        $s['workbench.preferredLightColorTheme'] = 'Crema Latte'
        $s['workbench.preferredDarkColorTheme'] = 'Crema Espresso'
        $s | ConvertTo-Json -Depth 32 | Set-Content "$user\settings.json" -Encoding utf8
        Say 'VS Code: Crema Latte / Crema Espresso, following the Windows theme'
    }

    # Firefox: userChrome.css with both palettes; the browser UI follows the Windows theme
    $ini = "$env:APPDATA\Mozilla\Firefox\profiles.ini"
    $m = if (Test-Path $ini) { Get-Content $ini | Select-String '^Default=(?!1$)(.+)$' | Select-Object -First 1 }
    if ($m) {
        $prof = $m.Matches[0].Groups[1].Value
        $dir = "$env:APPDATA\Mozilla\Firefox\$($prof -replace '/', '\')"
        $tpl = Get-Content "$Repo\dotfiles\caelestia\templates\firefox-userChrome.css" -Raw
        $css = foreach ($mode in 'latte', 'espresso') {
            $scheme = if ($mode -eq 'latte') { 'light' } else { 'dark' }
            "@media (prefers-color-scheme: $scheme) {`n$(Format-CremaTemplate $tpl (Read-CremaScheme $mode))}`n"
        }
        New-Item -ItemType Directory -Force "$dir\chrome" | Out-Null
        Set-Content "$dir\chrome\userChrome.css" ($css -join "`n") -Encoding utf8
        $pref = 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'
        if (-not ((Test-Path "$dir\user.js") -and (Select-String -Path "$dir\user.js" -SimpleMatch $pref -Quiet))) { Add-Content "$dir\user.js" $pref }
        Say "Firefox: userChrome.css -> $dir (applies on the next Firefox start)"
    } else { Say 'Firefox has no profile yet: start it once, then run -Part apps again' }

    # Chrome: one theme colour (policy); Chrome derives its own light and dark from it
    $key = 'HKCU:\Software\Policies\Google\Chrome'
    if (-not (Test-Path $key)) { New-Item $key -Force | Out-Null } # -Force creates the missing Google parent
    Set-ItemProperty $key -Name BrowserThemeColor -Value "#$((Read-CremaScheme latte).primary)"
    Say 'Chrome: BrowserThemeColor set (applies on the next Chrome start; chrome://policy shows it)'
}
