# Braise — couleurs de la ligne de commande
status is-interactive; or return

set -l text   ece6f2
set -l sub    c4bdd0
set -l muted  8e879c
set -l faint  5d576b
set -l amber  f0b27a
set -l sage   9fd4a8
set -l lagoon 7ccfc4
set -l lav    b8a4f0
set -l honey  ecd58a
set -l blue   8fb4f0
set -l coral  f08a9a
set -l sel    3a3348

set -g fish_color_normal          $text
set -g fish_color_command         $amber --bold
set -g fish_color_keyword         $lav
set -g fish_color_quote           $sage
set -g fish_color_redirection     $lagoon
set -g fish_color_end             $lav
set -g fish_color_error           $coral
set -g fish_color_param           $sub
set -g fish_color_valid_path      --underline
set -g fish_color_option          $blue
set -g fish_color_comment         $faint --italics
set -g fish_color_operator        $honey
set -g fish_color_escape          $honey
set -g fish_color_autosuggestion  $faint
set -g fish_color_cancel          $coral
set -g fish_color_search_match    --background=$sel
set -g fish_color_selection       --background=$sel
set -g fish_color_history_current --bold
set -g fish_color_cwd             $amber
set -g fish_color_user            $lav
set -g fish_color_host            $lagoon

set -g fish_pager_color_progress            $muted
set -g fish_pager_color_prefix              $amber --bold
set -g fish_pager_color_completion          $sub
set -g fish_pager_color_description         $muted --italics
set -g fish_pager_color_selected_background --background=$sel
set -g fish_pager_color_selected_prefix     $amber --bold --underline
