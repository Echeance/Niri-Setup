function x --description 'Extraire n\'importe quelle archive'
    if test (count $argv) -eq 0
        echo "usage : x <archive>…"; return 1
    end
    for f in $argv
        if not test -f $f
            set_color f08a9a; echo "✗ introuvable : $f"; set_color normal; continue
        end
        switch (string lower -- $f)
            case '*.tar.gz' '*.tgz' '*.tar.bz2' '*.tbz2' '*.tar.xz' '*.txz' '*.tar.zst' '*.tar'
                tar -xvf $f
            case '*.zip'; unzip $f
            case '*.7z';  7z x $f
            case '*.rar'; unrar x $f
            case '*.gz';  gunzip -k $f
            case '*.bz2'; bunzip2 -k $f
            case '*.xz';  unxz -k $f
            case '*.zst'; unzstd $f
            case '*'; echo "format inconnu : $f"; return 1
        end
    end
end
