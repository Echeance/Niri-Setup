# Abréviations : elles se déplient quand tu tapes Espace, donc
# l'historique garde la vraie commande.
status is-interactive; or return

# ── Fichiers ──
abbr -a l    'eza --icons --group-directories-first'
abbr -a ll   'eza -l --icons --git --group-directories-first --time-style=relative'
abbr -a la   'eza -la --icons --git --group-directories-first --time-style=relative'
abbr -a lt   'eza --tree --level=2 --icons --git-ignore'
abbr -a cat  'bat'
abbr -a cp   'cp -iv'
abbr -a mv   'mv -iv'
abbr -a del  'trash-put'
abbr -a md   'mkdir -pv'
abbr -a df   'duf'
abbr -a v    'nvim'
abbr -a c    'code .'
abbr -a -- - 'cd -'

# ── Système (Arch / CachyOS) ──
abbr -a up    'paru -Syu'
abbr -a ins   'paru -S'
abbr -a rmp   'paru -Rns'
abbr -a se    'paru -Ss'
abbr -a orph  'paru -Qdtq | paru -Rns -'
abbr -a sc    'systemctl'
abbr -a scu   'systemctl --user'
abbr -a jf    'journalctl -f'
abbr -a jerr  'journalctl -p err -b'
abbr -a top   'btop'
abbr -a ff    'fastfetch'
abbr -a h     'tldr'
abbr -a rl    'exec fish'

# ── Git ──
abbr -a g    'git'
abbr -a gs   'git status -sb'
abbr -a ga   'git add'
abbr -a gaa  'git add -A'
abbr -a gc   'git commit -m'
abbr -a gca  'git commit --amend --no-edit'
abbr -a gp   'git push'
abbr -a gpl  'git pull --rebase'
abbr -a gd   'git diff'
abbr -a gds  'git diff --staged'
abbr -a gco  'git switch'
abbr -a gcb  'git switch -c'
abbr -a gl   'git log --graph --pretty="%C(blue)%h%Creset %C(magenta)%ad%Creset %s%C(auto)%d %C(dim)— %an" --date=short -20'
abbr -a gst  'git stash'

# ── Bash-isms utiles ──
function __braise_last_cmd; echo $history[1]; end
function __braise_last_arg; echo $history[1] | string split ' ' | tail -1; end
abbr -a !! --position anywhere --function __braise_last_cmd
abbr -a '!$' --position anywhere --function __braise_last_arg

# ..., .... → remonter de plusieurs dossiers
function __braise_dots; echo cd (string repeat -n (math (string length -- $argv[1]) - 1) ../); end
abbr -a dotdot --regex '^\.\.+$' --function __braise_dots
