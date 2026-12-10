# ╭──────────────────────────────────────────────────────────╮
# │  Braise — configuration fish                             │
# │  Thème, abréviations et fonctions : voir conf.d/ et      │
# │  functions/.  Tape `aide` pour la liste des commandes.   │
# ╰──────────────────────────────────────────────────────────╯

# ── Environnement (tous les shells) ───────────────────────────
fish_add_path -g ~/.local/bin ~/.cargo/bin

set -gx EDITOR nvim
set -gx VISUAL nvim
set -gx PAGER less
set -gx LESS '-R --mouse --use-color -Dd+b$Du+c'
set -gx MANPAGER "sh -c 'col -bx | bat -l man -p'"
set -gx MANROFFOPT -c
set -gx BAT_THEME ansi

# Réglages personnels à garder hors de ce fichier
test -f ~/.config/caelestia/user-config.fish; and source ~/.config/caelestia/user-config.fish
test -f ~/.config/fish/local.fish; and source ~/.config/fish/local.fish

status is-interactive; or return

# ── Shell interactif ──────────────────────────────────────────

# fzf : Ctrl+R historique · Ctrl+T fichiers · Alt+C dossiers
set -gx FZF_DEFAULT_COMMAND 'fd --type f --hidden --follow --exclude .git'
set -gx FZF_CTRL_T_COMMAND $FZF_DEFAULT_COMMAND
set -gx FZF_ALT_C_COMMAND 'fd --type d --hidden --follow --exclude .git'
set -gx FZF_DEFAULT_OPTS "\
--height=45% --layout=reverse --border=rounded --info=inline-right \
--prompt='  ' --pointer='▌' --marker='┃' --separator='─' --scrollbar='│' \
--color=fg:#c4bdd0,fg+:#ece6f2,bg:-1,bg+:#2a2634,hl:#f0b27a,hl+:#f0b27a \
--color=border:#3b3647,label:#b8a4f0,prompt:#b8a4f0,pointer:#f0b27a \
--color=marker:#9fd4a8,spinner:#7ccfc4,info:#8e879c,header:#8e879c,query:#ece6f2"
set -gx FZF_CTRL_T_OPTS "--preview 'bat -n --color=always --line-range :200 {}'"
set -gx FZF_ALT_C_OPTS "--preview 'eza --tree --level=2 --icons --color=always {}'"
fzf --fish | source

# Prompt — les anciens prompts se replient en une seule ligne discrète
# après chaque commande : l'historique du terminal reste propre et aéré.
starship init fish | source
set -g fish_transient_prompt 1
function starship_transient_prompt_func
    starship module character $argv
end
function starship_transient_rprompt_func
    set_color 5d576b; date +%H:%M; set_color normal
end

# Raccourcis clavier
bind ctrl-e 'fe; commandline -f repaint'     # ouvrir un fichier avec fzf
bind alt-z  'fcd; commandline -f repaint'    # aller dans un dossier avec fzf
bind alt-l  'echo; ll; commandline -f repaint'
