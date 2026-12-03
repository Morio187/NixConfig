# crema: puts latte (day) or espresso (night) on the parts of Windows that don't follow the
# app theme by themselves. Auto Dark Mode runs this after every switch (see windows/install.ps1);
# run it by hand with -Mode latte or -Mode espresso. Terminal, VS Code and crema-win follow the
# app theme on their own.
param([ValidateSet('auto', 'latte', 'espresso')][string]$Mode = 'auto')

$ErrorActionPreference = 'Stop'
$Repo = Split-Path (Split-Path $PSScriptRoot)

if ($Mode -eq 'auto') {
    $light = Get-ItemPropertyValue 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' AppsUseLightTheme
    $Mode = if ($light -eq 0) { 'espresso' } else { 'latte' }
}
$file = if ($Mode -eq 'latte') { 'coffee\latte\light.txt' } else { 'coffee\espresso\dark.txt' }
$c = @{}
foreach ($l in Get-Content "$Repo\caelestia-schemes\$file") { $k, $v = $l -split ' ', 2; if ($v) { $c[$k] = $v.Trim() } }

# GlazeWM: border colours into the generated config, then reload if it runs
$dir = "$env:USERPROFILE\.glzr\glazewm"
New-Item -ItemType Directory -Force $dir | Out-Null
$yaml = (Get-Content "$Repo\windows\glazewm\config.yaml" -Raw).Replace('{{primary}}', $c.primary).Replace('{{outline}}', $c.outline)
Set-Content "$dir\config.yaml" $yaml -Encoding utf8 -NoNewline
if (Get-Process glazewm -ErrorAction SilentlyContinue) {
    & "$env:ProgramFiles\glzr.io\GlazeWM\cli\glazewm.exe" command wm-reload-config | Out-Null
}

# Cursors: the crema scheme for this mode, if install.ps1 -Part cursors built it
$cur = "$env:LOCALAPPDATA\crema\cursors\crema-$Mode"
if (Test-Path $cur) {
    # Windows' order for a cursor scheme; roles crema doesn't draw keep the Windows default
    $roles = 'Arrow', 'Help', 'AppStarting', 'Wait', 'Crosshair', 'IBeam', 'NWPen', 'No', 'SizeNS', 'SizeWE',
             'SizeNWSE', 'SizeNESW', 'SizeAll', 'UpArrow', 'Hand', 'Pin', 'Person'
    $key = 'HKCU:\Control Panel\Cursors'
    $paths = foreach ($r in $roles) {
        $f = @("$cur\$r.cur", "$cur\$r.ani") | Where-Object { Test-Path $_ } | Select-Object -First 1
        $p = if ($f) { $f } else { '' }
        Set-ItemProperty $key -Name $r -Value $p
        $p
    }
    Set-ItemProperty $key -Name '(default)' -Value "crema-$Mode"
    Set-ItemProperty $key -Name 'Scheme Source' -Value 1 -Type DWord # a user scheme
    if (-not (Test-Path "$key\Schemes")) { New-Item "$key\Schemes" | Out-Null }
    Set-ItemProperty "$key\Schemes" -Name "crema-$Mode" -Value ($paths -join ',')
    Add-Type -Namespace Crema -Name Native -MemberDefinition '[DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a, uint b, System.IntPtr c, uint d);'
    [Crema.Native]::SystemParametersInfo(0x57, 0, [IntPtr]::Zero, 3) | Out-Null # SPI_SETCURSORS, update ini + broadcast
}

Write-Host "crema: $Mode"
