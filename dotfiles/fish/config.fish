if status is-interactive
    # Starship custom prompt
    command -v starship &> /dev/null && starship init fish | source

    # Direnv + Zoxide
    command -v direnv &> /dev/null && direnv hook fish | source
    command -v zoxide &> /dev/null && zoxide init fish --cmd cd | source

    # Better ls
    command -v eza &> /dev/null && alias ls='eza --icons --group-directories-first -1'

    # Abbrs
    abbr lg 'lazygit'
    abbr gd 'git diff'
    abbr ga 'git add .'
    abbr gc 'git commit -am'
    abbr gl 'git log'
    abbr gs 'git status'
    abbr gst 'git stash'
    abbr gsp 'git stash pop'
    abbr gp 'git push'
    abbr gpl 'git pull'
    abbr gsw 'git switch'
    abbr gsm 'git switch main'
    abbr gb 'git branch'
    abbr gbd 'git branch -d'
    abbr gco 'git checkout'
    abbr gsh 'git show'

    abbr l 'ls'
    abbr ll 'ls -l'
    abbr la 'ls -a'
    abbr lla 'ls -la'

    # Custom colours
    # Disabled: foot uses its own dark colours (foot.ini) instead of the Caelestia scheme
    # cat ~/.local/state/caelestia/sequences.txt 2> /dev/null

    # For jumping between prompts in foot terminal
    function mark_prompt_start --on-event fish_prompt
        echo -en "\e]133;A\e\\"
    end

    # Order up (crema): a command over 30 s that ends while its terminal is not focused prints a ticket
    function order_up --on-event fish_postexec
        set -l st $status
        test "$CMD_DURATION" -gt 30000; or return
        set -l term (ps -o ppid= -p $fish_pid | string trim)
        test (hyprctl activewindow -j 2>/dev/null | jq .pid) = "$term"; and return
        set -l cmd (string join ' ' -- $argv | string replace -ra '\s+' ' ' | string replace -a ']==]' '' | string shorten -m 80)
        hyprctl dispatch "hl.dsp.event([==[crema-order $CMD_DURATION $st $cmd]==])" >/dev/null 2>&1
    end

    # Custom fish config
    set -q XDG_CONFIG_HOME && set -l cConf $XDG_CONFIG_HOME/caelestia || set -l cConf $HOME/.config/caelestia
    source $cConf/user-config.fish 2> /dev/null
end
