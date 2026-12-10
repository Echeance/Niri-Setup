function fe --description 'Choisir un ou des fichiers avec fzf et les ouvrir dans $EDITOR'
    set -l files (fd --type f --hidden --follow --exclude .git . $argv[1] 2>/dev/null \
        | fzf --multi --border-label=' ouvrir ' --preview 'bat -n --color=always --line-range :200 {}')
    test -n "$files"; and $EDITOR $files
end
