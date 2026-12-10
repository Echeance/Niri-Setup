function fcd --description 'Choisir un dossier avec fzf et y aller'
    set -l dir (fd --type d --hidden --follow --exclude .git . $argv[1] 2>/dev/null \
        | fzf --border-label=' dossier ' --preview 'eza --tree --level=2 --icons --color=always {}')
    test -n "$dir"; and cd -- $dir
end
