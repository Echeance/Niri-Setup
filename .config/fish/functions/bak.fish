function bak --description 'Copie de sauvegarde horodatée (fichier.bak-AAAAMMJJ-HHMM)'
    for f in $argv
        cp -a -- $f "$f.bak-"(date +%Y%m%d-%H%M); and echo "✓ $f.bak-"(date +%Y%m%d-%H%M)
    end
end
