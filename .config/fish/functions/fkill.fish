function fkill --description 'Choisir des processus avec fzf et les arrêter'
    set -l pids (ps -u $USER -o pid=,%cpu=,%mem=,comm= --sort=-%cpu \
        | fzf --multi --border-label=' tuer ' --header='PID   CPU  MEM  commande' \
        | awk '{print $1}')
    test -n "$pids"; and kill $argv $pids; and echo "✓ arrêté : $pids"
end
