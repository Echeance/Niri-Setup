function note --description 'Notes rapides : note <texte> · note (lire) · note -e (éditer)'
    set -l f ~/Documents/notes.md
    switch "$argv[1]"
        case ''
            test -f $f; and bat --style=plain -l md $f; or echo "aucune note"
        case -e
            $EDITOR $f
        case '*'
            mkdir -p (dirname $f)
            echo "- "(date '+%d/%m %H:%M')" · $argv" >> $f; and echo "✓ noté"
    end
end
