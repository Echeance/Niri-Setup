function aide --description 'Liste les commandes et raccourcis de cette configuration'
    set -l b (set_color f0b27a --bold); set -l m (set_color b8a4f0); set -l d (set_color 8e879c); set -l n (set_color normal)
    echo
    echo "$m  ◆ Braise$n $d— aide-mémoire$n"
    echo
    echo "$b  Fonctions$n"
    for f in mkcd x bak fcd fe frg fkill ports meteo copier note
        printf "    $m%-8s$n %s\n" $f (functions -Dv $f | sed -n 5p)
    end
    echo
    echo "$b  Raccourcis$n"
    printf "    $m%-8s$n %s\n" Ctrl+R "historique (fzf)" Ctrl+T "insérer un fichier" \
        Alt+C "aller dans un dossier" Alt+Z "dossier, aperçu en arbre" Ctrl+E "ouvrir un fichier" \
        Alt+S "ajouter sudo" Alt+L "lister le dossier" Alt+E "éditer la commande dans nvim"
    echo
    echo "$b  Abréviations$n $d(se déplient avec Espace)$n"
    abbr --show | string replace -r "^abbr -a (?:--position \S+ )?(?:--regex \S+ )?(?:--function \S+ )?(?:-- )?(\S+) ?(.*)" '$1\t$2' \
        | string replace -a "'" '' | string match -v -r '^(!!|!\$|dotdot)' | column -t -s \t | sed "s/^/    /"
    printf "    $m%-8s$n %s\n" '!!' "dernière commande (ex : sudo !!)" '!$' "dernier argument" \
        '... ....' "remonter de 2, 3… dossiers"
    echo
end
