function copier --description 'Copier un fichier ou l\'entrée standard dans le presse-papiers'
    if test (count $argv) -gt 0
        wl-copy < $argv[1]
    else
        wl-copy
    end
    and echo "✓ copié"
end
