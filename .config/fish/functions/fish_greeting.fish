function fish_greeting --description 'Accueil : fastfetch dans les vrais terminaux assez larges'
    # Pas d'accueil dans VS Code, les sous-shells, ou si le terminal est étroit
    test "$TERM_PROGRAM" = vscode; and return
    test (count $SHLVL) -gt 0; and test "$SHLVL" -gt 2; and return
    test $COLUMNS -lt 70; and return
    command -q fastfetch; and fastfetch
end
