# crema: PowerShell profile, the Windows twin of dotfiles/fish/config.fish.
# $PROFILE dot-sources this file (set up by windows/install.ps1), so edits apply in the next shell.

$global:CremaRoot = Split-Path (Split-Path $PSScriptRoot) # repo root

# Latte or espresso: follows Windows' app theme, which Auto Dark Mode flips at 07:00 and 19:00
function global:Test-CremaDark {
    (Get-ItemPropertyValue 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' AppsUseLightTheme -ErrorAction SilentlyContinue) -eq 0
}

# Starship prompt, direnv, zoxide (as `cd`). direnv finds its config dir through HOME, which Windows doesn't set.
if (-not $env:HOME) { $env:HOME = $env:USERPROFILE }
if (Get-Command starship -ErrorAction SilentlyContinue) { Invoke-Expression (& starship init powershell --print-full-init | Out-String) }
if (Get-Command direnv -ErrorAction SilentlyContinue) { Invoke-Expression (& direnv hook pwsh | Out-String) }
if (Get-Command zoxide -ErrorAction SilentlyContinue) { Invoke-Expression (& zoxide init powershell --cmd cd | Out-String) }

# Better ls
if (Get-Command eza -ErrorAction SilentlyContinue) {
    Remove-Item Alias:ls -Force -ErrorAction SilentlyContinue
    function global:ls { eza --icons --group-directories-first -1 @args }
}

# Abbreviations: like fish's abbr, a word typed first on the line expands on Space or Enter
$global:CremaAbbr = @{
    lg  = 'lazygit'
    gd  = 'git diff'
    ga  = 'git add .'
    gc  = 'git commit -am'
    gl  = 'git log'
    gs  = 'git status'
    gst = 'git stash'
    gsp = 'git stash pop'
    gp  = 'git push'
    gpl = 'git pull'
    gsw = 'git switch'
    gsm = 'git switch main'
    gb  = 'git branch'
    gbd = 'git branch -d'
    gco = 'git checkout'
    gsh = 'git show'
    l   = 'ls'
    ll  = 'ls -l'
    la  = 'ls -a'
    lla = 'ls -la'
}

function global:Expand-CremaAbbr {
    $line = $null; $cursor = $null
    [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]$line, [ref]$cursor)
    if ($cursor -eq $line.Length -and $line -match '^(\s*)(\S+)$' -and $global:CremaAbbr.ContainsKey($Matches[2])) {
        [Microsoft.PowerShell.PSConsoleReadLine]::Replace(0, $line.Length, $Matches[1] + $global:CremaAbbr[$Matches[2]])
    }
}

if (Get-Module PSReadLine) {
    Set-PSReadLineKeyHandler -Key Spacebar -ScriptBlock { Expand-CremaAbbr; [Microsoft.PowerShell.PSConsoleReadLine]::Insert(' ') }
    Set-PSReadLineKeyHandler -Key Enter -ScriptBlock { Expand-CremaAbbr; [Microsoft.PowerShell.PSConsoleReadLine]::AcceptLine() }
}

# Palette slots 16-18 carry primary, secondary and tertiary, as on foot (the fastfetch mug uses them)
function global:Set-CremaPalette {
    $c = if (Test-CremaDark) { 'd9a877', 'cfb495', 'e3a896' } else { '784620', '684c35', '794133' }
    $e = [char]27
    for ($i = 0; $i -lt 3; $i++) {
        $h = $c[$i]
        [Console]::Write("$e]4;$(16 + $i);rgb:$($h.Substring(0,2))/$($h.Substring(2,2))/$($h.Substring(4,2))$e\")
    }
}

# Greeting: the crema mug
if ($Host.Name -eq 'ConsoleHost' -and (Get-Command fastfetch -ErrorAction SilentlyContinue)) {
    Set-CremaPalette
    fastfetch -c "$CremaRoot\windows\fastfetch\config.jsonc" --logo "$CremaRoot\dotfiles\fastfetch\mug.txt" --key-padding-left 1
}
