function frg --description 'Chercher du texte dans les fichiers et ouvrir le résultat'
    test (count $argv) -eq 0; and begin; echo "usage : frg <texte>"; return 1; end
    set -l hit (rg --line-number --no-heading --color=always --smart-case -- "$argv" \
        | fzf --ansi --delimiter : --border-label=" $argv " \
              --preview 'bat --color=always --highlight-line {2} {1}' \
              --preview-window '+{2}-/2')
    test -n "$hit"; or return
    set -l parts (string split : -- $hit)
    $EDITOR +$parts[2] $parts[1]
end
