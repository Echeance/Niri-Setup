# Niri-Setup

Personal Niri configuration for Arch Linux / CachyOS: niri, eww, rofi and Wallpaper Engine for the desktop, plus fish, Starship and fastfetch for the shell, all in the **Braise** palette.

Based on [niri-land](https://github.com/kianblakley/niri-land/tree/main).

## Installation

```bash
git clone https://github.com/Echeance/Niri-Setup.git
cd Niri-Setup
./install.sh
```

The script:

1. installs the packages from the official repos, then the AUR ones (`eww`, `awww`, `linux-wallpaperengine-git`, `bibata-cursor-theme-bin`) through `paru` or `yay`;
2. copies `.config` and `.local` into your home folder, after backing up every file it replaces to `~/.niri-setup-backup/<date>/`. Broken symlinks left by old dotfiles are replaced too;
3. adapts the paths in the niri config to your home folder;
4. adds the Braise palette to `kitty.conf` without overwriting it;
5. enables the user services (`overviewlistener`, `swww`);
6. offers to make fish your default shell.

| Option | Effect |
|---|---|
| `--no-packages` | copy the configs only |
| `--dry-run` | show what would be done, change nothing |
| `--yes` | answer yes to every question |

## Contents

| Part | Files |
|---|---|
| Compositor | `.config/niri/config.kdl`: animations (springs, "pop" window open/close), shadows, no gaps |
| Monitors and animated wallpaper | `.local/bin/display-auto`, `we-start`, `we-select` (Mod+B), `we-watch`, `wallpaper-output` |
| Widgets and menus | `.config/eww`, `.config/rofi`, `.local/bin/appdrawer` (Mod+D), `powermenu` (Mod+P), `volumeosd` |
| Shell | `.config/fish` (theme, abbreviations, fzf functions; type `aide`), `.config/starship.toml` |
| Terminal | `.config/kitty/custom.conf`: Braise palette, transparency, tuned for 240 Hz |
| System info | `.config/fastfetch/config.jsonc`, `.config/btop` |
| Legacy | `.config/waybar`, `.config/mako`, `swww.service`, `bgselector`, `colorwaybar` |

### Wallpaper Engine

- `we-start` restores the last wallpaper chosen with `we-select` when niri starts.
- `we-watch` relaunches it when the monitor is turned off and on again: niri closes the wallpaper surface when the DisplayPort output disconnects.
- The wallpaper's sound is muted (`--silent`) and its audio stream is marked *passive*, so the audio output can go to sleep. Otherwise some USB headphone adapters hiss constantly.
- You need Steam and the Wallpaper Engine game, installed.

## Braise palette

| Role | Colour |
|---|---|
| Background | `#16141c` |
| Text | `#ece6f2` |
| Amber (main) | `#f0b27a` |
| Lavender | `#b8a4f0` |
| Sage | `#9fd4a8` |
| Lagoon | `#7ccfc4` |
| Honey | `#ecd58a` |
| Cornflower | `#8fb4f0` |
| Coral (errors) | `#f08a9a` |

## Adapts to the machine

Nothing hardware-specific is hardcoded:

- **Monitors**: `display-auto` sets each monitor to its native resolution at the highest refresh rate it offers. It runs when niri starts, when a monitor is reconnected, and when the niri config is reloaded. To force a mode, add an `output` block to `config.kdl` (there is an example in a comment).
- **GPU**: niri picks the primary GPU itself.
- **Wallpaper**: the output is detected automatically (`wallpaper-output`).
- **Mouse battery (eww)**: read from whichever Razer mouse is connected, wherever the kernel puts it.

Personal shell settings go in `~/.config/fish/local.fish`, which the installer never overwrites.
