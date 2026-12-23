#!/usr/bin/env bash
# ╭──────────────────────────────────────────────────────────────╮
# │  Niri-Setup — installation automatique                       │
# │  Arch Linux / CachyOS · niri + eww + Nocta Œil + WE           │
# │  Shell fish + Starship + fastfetch · palette « Braise »       │
# ╰──────────────────────────────────────────────────────────────╯
#
# Usage : ./install.sh [options]
#   --no-packages   ne pas installer de paquets, copier seulement les configs
#   --dry-run       montrer ce qui serait fait, sans rien modifier
#   --yes           répondre oui à toutes les questions
#   -h, --help      afficher cette aide
#
# Tout fichier existant qui serait remplacé est d'abord sauvegardé dans
# ~/.niri-setup-backup/<date>/ avec la même arborescence.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="$HOME/.niri-setup-backup/$(date +%Y%m%d-%H%M%S)"
INSTALL_PACKAGES=1
DRY_RUN=0
ASSUME_YES=0

# ── Paquets ────────────────────────────────────────────────────
PKGS_REPO=(
    niri xwayland-satellite xdg-desktop-portal-gnome
    rofi waybar mako swaylock brightnessctl playerctl libnotify jq imagemagick
    wl-clipboard pipewire wireplumber pipewire-pulse easyeffects
    kitty fish starship fastfetch eza bat fzf fd ripgrep btop duf trash-cli tealdeer neovim
    ttf-jetbrains-mono-nerd ttf-nerd-fonts-symbols
    gtk4 gtk4-layer-shell python-gobject python-opengl python-pillow upower
    bluez bluez-utils blueman power-profiles-daemon pavucontrol hyprpicker libpulse inter-font ttf-cormorant
)
PKGS_AUR=(
    eww awww linux-wallpaperengine-git bibata-cursor-theme-bin
)
# Codec Bluetooth LHDC v5 pour PipeWire (compilé depuis les sources, donc installé à part)
PKG_LHDC=pipewire-lhdc-meta

# ── Affichage ──────────────────────────────────────────────────
c_amber=$'\e[38;2;240;178;122m'; c_lav=$'\e[38;2;184;164;240m'
c_sage=$'\e[38;2;159;212;168m';  c_coral=$'\e[38;2;240;138;154m'
c_dim=$'\e[38;2;142;135;156m';   c_off=$'\e[0m'
step() { printf '\n%s◆ %s%s\n' "$c_amber" "$*" "$c_off"; }
info() { printf '  %s%s%s\n' "$c_dim" "$*" "$c_off"; }
ok()   { printf '  %s✓%s %s\n' "$c_sage" "$c_off" "$*"; }
warn() { printf '  %s!%s %s\n' "$c_coral" "$c_off" "$*"; }
die()  { printf '%s✗ %s%s\n' "$c_coral" "$*" "$c_off" >&2; exit 1; }
run()  { if (( DRY_RUN )); then info "[simulation] $*"; else "$@"; fi; }
ask() {
    (( ASSUME_YES )) && return 0
    local r; read -r -p "  $1 [o/N] " r
    [[ "$r" =~ ^[oOyY]$ ]]
}

usage() { sed -n '8,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0; }

for arg in "$@"; do
    case "$arg" in
        --no-packages) INSTALL_PACKAGES=0 ;;
        --dry-run)     DRY_RUN=1 ;;
        --yes|-y)      ASSUME_YES=1 ;;
        -h|--help)     usage ;;
        *) die "option inconnue : $arg (voir --help)" ;;
    esac
done

printf '%s\n  Niri-Setup%s %s— installation%s\n' "$c_lav" "$c_off" "$c_dim" "$c_off"
(( DRY_RUN )) && warn "mode simulation : rien ne sera modifié"
[[ $EUID -eq 0 ]] && die "lance ce script avec ton utilisateur, pas en root"

# ── 1. Paquets ─────────────────────────────────────────────────
if (( INSTALL_PACKAGES )); then
    step "Paquets"
    command -v pacman >/dev/null || die "pacman introuvable : ce script vise Arch Linux / CachyOS (ou --no-packages)"

    helper=""
    for h in paru yay; do command -v "$h" >/dev/null && { helper="$h"; break; }; done

    info "dépôts officiels : ${PKGS_REPO[*]}"
    run sudo pacman -S --needed --noconfirm "${PKGS_REPO[@]}"

    if [[ -n "$helper" ]]; then
        info "AUR via $helper : ${PKGS_AUR[*]}"
        run "$helper" -S --needed --noconfirm "${PKGS_AUR[@]}"
    else
        warn "aucun assistant AUR (paru ou yay) : installe à la main ${PKGS_AUR[*]} $PKG_LHDC"
    fi

    # Facultatif : un échec de compilation ne doit pas arrêter l'installation
    if pacman -Q "$PKG_LHDC" >/dev/null 2>&1; then
        ok "codec LHDC v5 déjà installé"
    elif [[ -n "$helper" ]]; then
        info "codec LHDC v5 : $PKG_LHDC (compilation de PipeWire, quelques minutes)"
        if run "$helper" -S --needed --noconfirm "$PKG_LHDC"; then
            ok "codec LHDC v5 installé, actif à la prochaine session"
        else
            warn "codec LHDC v5 non installé : les autres codecs fonctionnent, réessaie avec « $helper -S $PKG_LHDC »"
        fi
    fi
    ok "paquets installés"
fi

# ── 2. Fichiers de configuration ───────────────────────────────
step "Configuration"

install_file() {   # $1 = chemin relatif au dépôt (et à $HOME)
    local rel="$1" src="$REPO_DIR/$1" dst="$HOME/$1"
    if [[ -e "$dst" || -L "$dst" ]]; then
        if [[ -f "$dst" ]] && cmp -s "$src" "$dst"; then return 0; fi
        run mkdir -p "$BACKUP_DIR/$(dirname "$rel")"
        # Un lien cassé est sauvegardé tel quel puis remplacé par un vrai fichier
        run cp -P "$dst" "$BACKUP_DIR/$rel"
        run rm -f "$dst"
    fi
    run mkdir -p "$(dirname "$dst")"
    run cp "$src" "$dst"
    info "$rel"
}

# Un dossier de destination peut être un lien cassé (anciens dotfiles supprimés)
fix_dir() {
    local d="$HOME/$1"
    if [[ -L "$d" && ! -e "$d" ]]; then
        run mkdir -p "$BACKUP_DIR/$(dirname "$1")"
        run mv "$d" "$BACKUP_DIR/$1"
        warn "lien cassé remplacé : ~/$1"
    fi
}
for d in .config/niri .config/fish .config/fastfetch .config/kitty .config/btop .config/eww \
         .config/rofi .config/waybar .config/mako; do fix_dir "$d"; done
[[ -L "$HOME/.config/starship.toml" && ! -e "$HOME/.config/starship.toml" ]] && fix_dir .config/starship.toml

count=0
while IFS= read -r -d '' f; do
    install_file "${f#"$REPO_DIR/"}"
    count=$((count + 1))
done < <(find "$REPO_DIR/.config" "$REPO_DIR/.local" -type f -print0 | sort -z)
ok "$count fichiers en place"

# Chemins personnels de la config niri
if (( ! DRY_RUN )); then
    sed -i "s|\$HOME|$HOME|g" "$HOME/.config/niri/config.kdl"
fi
ok "chemins de niri adaptés à $HOME"

run chmod +x "$HOME"/.local/bin/{appdrawer,bgselector,colorwaybar,overviewlistener,powermenu,volumeosd,we-select,we-start,we-watch,wallpaper-output,display-auto,nocta-eye,ares-wallpaper,ares-theme,battery-status,control-center}
ok "scripts rendus exécutables"

# kitty : garder le kitty.conf existant, y ajouter la palette Braise
kconf="$HOME/.config/kitty/kitty.conf"
if [[ ! -f "$kconf" ]]; then
    (( DRY_RUN )) || cat > "$kconf" <<'EOF'
font_family                 JetBrainsMono Nerd Font
font_size                   12
window_padding_width        10
hide_window_decorations     yes
confirm_os_window_close     0
enable_audio_bell           no
dynamic_background_opacity  yes

include custom.conf
EOF
    ok "kitty.conf créé"
elif ! grep -qE '^\s*include\s+(\$HOME/\.config/kitty/)?custom\.conf' "$kconf"; then
    (( DRY_RUN )) || printf '\n# Palette Braise et réglages de fluidité\ninclude custom.conf\n' >> "$kconf"
    ok "palette Braise ajoutée à kitty.conf"
fi

# Dossiers attendus par les scripts
run mkdir -p "$HOME/Pictures/wallpapers" "$HOME/Pictures/Screenshots" "$HOME/.config/wallpaperengine"

# Fond d'écran par défaut : L'Œil d'Arès (l'ancien choix Wallpaper Engine est sauvegardé ; Mod+B pour changer ;
# un thème ARES déjà choisi est gardé)
we_cur="$HOME/.config/wallpaperengine/current"
if [[ "$(cat "$we_cur" 2>/dev/null)" != nocta-eye && "$(cat "$we_cur" 2>/dev/null)" != ares:* ]]; then
    if [[ -s "$we_cur" ]]; then
        run mkdir -p "$BACKUP_DIR/.config/wallpaperengine"
        run cp "$we_cur" "$BACKUP_DIR/.config/wallpaperengine/current"
    fi
    (( DRY_RUN )) || echo "ares:eye:ascii" > "$we_cur"
fi
ok "fond d'écran par défaut : thème ARES"

# ── 3. Services ────────────────────────────────────────────────
step "Services"
if command -v systemctl >/dev/null; then
    run systemctl --user daemon-reload
    for s in overviewlistener.service swww.service; do
        run systemctl --user enable "$s" >/dev/null 2>&1 && ok "$s activé" || warn "$s non activé"
    done
    for s in bluetooth.service power-profiles-daemon.service; do
        systemctl is-enabled "$s" >/dev/null 2>&1 && continue
        run sudo systemctl enable --now "$s" && ok "$s activé" || warn "$s non activé"
    done
fi

# Appliquer tout de suite dans la session niri en cours : fond d'écran et widgets eww
if pgrep -x niri >/dev/null && (( ! DRY_RUN )); then
    pkill -x linux-wallpaper 2>/dev/null || true
    # nocta-eye : l'ancien fond, s'il tourne encore d'une version précédente
    pkill -f "/.local/bin/(ares-wallpaper|nocta-eye)" 2>/dev/null || true
    pkill -f "/.local/bin/we-watch" 2>/dev/null || true
    for _ in 1 2 3 4 5 6; do
        pgrep -x linux-wallpaper >/dev/null || pgrep -f "/.local/bin/(ares-wallpaper|nocta-eye)" >/dev/null || break
        sleep 0.5
    done
    setsid "$HOME/.local/bin/we-start" >/dev/null 2>&1 < /dev/null &
    setsid "$HOME/.local/bin/we-watch" >/dev/null 2>&1 < /dev/null &
    ok "fond d'écran relancé"
    if command -v eww >/dev/null && eww ping >/dev/null 2>&1; then
        eww reload >/dev/null 2>&1 && ok "widgets eww rechargés" || warn "eww reload a échoué"
        eww open desk >/dev/null 2>&1 || true
    fi
fi

# ── 4. Shell par défaut ────────────────────────────────────────
step "Shell"
fish_path="$(command -v fish || true)"
if [[ -z "$fish_path" ]]; then
    warn "fish n'est pas installé"
elif [[ "$(getent passwd "$USER" | cut -d: -f7)" == "$fish_path" ]]; then
    ok "fish est déjà ton shell"
elif ask "Faire de fish ton shell par défaut ?"; then
    run chsh -s "$fish_path" && ok "fish devient ton shell à la prochaine connexion"
else
    info "shell inchangé"
fi

# ── Fin ────────────────────────────────────────────────────────
step "Terminé"
[[ -d "$BACKUP_DIR" ]] && info "anciens fichiers sauvegardés dans $BACKUP_DIR"
if pgrep -x niri >/dev/null && (( ! DRY_RUN )); then
    niri validate >/dev/null 2>&1 && ok "config niri valide (rechargée automatiquement)" || warn "niri signale une erreur : lance « niri validate »"
fi
info "Fond d'écran : L'Œil d'Arès par défaut ; Mod+B pour choisir un fond Wallpaper Engine (Steam et le jeu requis)"
info "Dans un nouveau terminal, tape « aide » pour la liste des commandes du shell"
