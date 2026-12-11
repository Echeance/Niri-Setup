# Niri-Setup

Personal Niri configuration for Arch Linux / CachyOS: niri, eww, rofi, the **ARES** animated themes and Wallpaper Engine for the desktop, plus fish, Starship and fastfetch for the shell, all in the **Braise** palette.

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
| Monitors and animated wallpaper | `.local/bin/display-auto`, `ares-wallpaper`, `ares-theme` (Mod+Shift+B), `we-start`, `we-select` (Mod+B), `we-watch`, `wallpaper-output`, `.local/share/ares`, `wallpaper-engine/` |
| Widgets and menus | `.config/eww`, `.config/rofi`, `.local/bin/appdrawer` (Mod+D), `powermenu` (Mod+P), `volumeosd`, `battery-status` |
| Shell | `.config/fish` (theme, abbreviations, fzf functions; type `aide`), `.config/starship.toml` |
| Terminal | `.config/kitty/custom.conf`: Braise palette, transparency, tuned for 240 Hz |
| System info | `.config/fastfetch/config.jsonc`, `.config/btop` |
| Legacy | `.config/waybar`, `.config/mako`, `swww.service`, `bgselector`, `colorwaybar` |

### Nothing hardcoded

- **Batteries**: `battery-status` finds every battery itself: the laptop battery, USB and Bluetooth devices
  (`/sys/class/power_supply`), Razer mice and headsets (OpenRazer driver) and anything UPower knows. The eww widget
  shows one pill per battery (⚡ while charging, name on hover) and hides itself when there is none.
- **Monitor**: the wallpaper output and the refresh rate are read from niri (`wallpaper-output`, `display-auto`).
- **Steam**: the Wallpaper Engine Workshop folder is found in a native, `~/.steam` or Flatpak install, or in any
  other Steam library listed in `libraryfolders.vdf`.

### ARES animated themes (default wallpaper)

The live wallpapers of my Ares Android ROM (named after the Greek god of war), drawn on the GPU with the **same
shaders as the phone** (`.local/share/ares/shaders`, AGSL translated to GLSL at launch) by `.local/bin/ares-wallpaper`
(Python + GTK4 + gtk4-layer-shell). Six mythological scenes, each in a normal and an ASCII variant:

| Scene | What happens | Pointer |
|---|---|---|
| Eye of Ares (`eye`) | the god's eye behind his helmet: blinks, gets bored, falls asleep; provoked, it rages | it follows the pointer; click the iris, rub it, circle it, stroke above it |
| The Aspis (`aspis`) | Ares' bronze shield eclipsing a crown of fire | the torchlight follows the pointer; click to strike |
| The Helm (`heaume`) | Ares awakens under his Corinthian helm, crest of fire | hold the button: he flies into a rage |
| Blood Moon (`lune`, always black and red) | Iliad V: Ares duels Diomedes, Athena guides the spear, Ares wounded roars | click: next assault |
| Phobos & Deimos (`phobos`) | Mars and his sons Fear and Terror: transits, meteor showers, the god's constellation | drag to spin the planet |
| The Amphora (`amphore`) | black-figure vase: Ares against Heracles and Athena, until Zeus's thunderbolt | drag to spin the vase |

- **Mod+B** (`we-select`) lists the 12 ARES themes with previews, then the Wallpaper Engine wallpapers.
  `install.sh` makes the ASCII Eye of Ares the default (the old `nocta-eye` name still works).
- **Mod+Shift+B** (`ares-theme menu`, or `ares-theme <palette>`): Ares palettes (`sang`, `airain`, `torche`,
  `thrace`, `pourpre`, `phobos`) recolour the wallpaper live and the desktop (kitty, Starship, fish, btop, eww, niri
  focus ring). `ares-theme braise` restores the Braise colours exactly.
- After swaylock: a red "power-on" scan. Full speed only while something moves, 30 fps at rest, 8 fps asleep.
- `wallpaper-engine/`: the same 12 themes as Wallpaper Engine **web** projects (Windows: open the folder in the
  Wallpaper Engine editor, or copy it into `myprojects`). Properties: palette, ASCII, max fps; mouse input on.

### Wallpaper Engine

- `we-start` restores the last wallpaper chosen with `we-select` when niri starts (Eye of Ares if none).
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
