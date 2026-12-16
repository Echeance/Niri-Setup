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
| Monitors and animated wallpaper | `.local/bin/display-auto`, `ares-painting`, `ares-wallpaper`, `ares-theme` (Mod+Shift+B), `we-start`, `we-select` (Mod+B), `we-watch`, `wallpaper-output`, `.local/share/ares`, `wallpaper-engine/` |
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

### ARES living paintings and animated themes (default wallpaper)

<p align="center">
  <img src="docs/ares_cimier.webp" width="32%" alt="Crest of Fire">
  <img src="docs/ares_troie.webp" width="32%" alt="Before Troy">
  <img src="docs/ares_char.webp" width="32%" alt="Chariot of Terror">
</p>

The live wallpapers of my Ares Android ROM (named after the Greek god of war), drawn on the GPU with the **same
shaders as the phone** (AGSL translated to GLSL at launch), Python + GTK4 + gtk4-layer-shell.

**Living paintings** (`.local/bin/ares-painting`, paintings in `.local/share/ares/paintings`): mythological oil
paintings that move. Each canvas comes with a depth map, the direction of every brush stroke and a "living matter"
mask; the shader makes the paint flow along its own brush strokes, adds embers, flickering firelight and depth
parallax.

| Painting | What moves | Pointer |
|---|---|---|
| Crest of Fire (`cimier`) | Ares leaps into battle, the fire of his crest pours across the canvas | warm torchlight + parallax · click: the canvas flares up |
| Before Troy (`troie`) | *Iliad* V: Ares charges through burning Troy, Athena's owl rises from the smoke | click: a blast wave |
| Chariot of Terror (`char`) | Ares drives his golden chariot through the storm | click: lightning strikes behind the god |

**Eye of Ares** (`.local/bin/ares-wallpaper`, normal and ASCII): the god's eye behind his helmet blinks, gets
bored, falls asleep and rages when provoked; it follows the pointer (click the iris, rub it, circle it, stroke above it).

- **Mod+B** (`we-select`) lists the ARES paintings and themes with previews, then the Wallpaper Engine wallpapers.
  `install.sh` makes the ASCII Eye of Ares the default (the old `nocta-eye` name still works; a theme that no longer
  exists falls back to the eye).
- **Mod+Shift+B** (`ares-theme menu`, or `ares-theme <palette>`): Ares palettes (`sang`, `airain`, `torche`,
  `thrace`, `pourpre`, `phobos`) recolour the eye live and the desktop (kitty, Starship, fish, btop, eww, niri
  focus ring). `ares-theme braise` restores the Braise colours exactly.
- Power: full speed only while something moves, 30 fps at rest (8 fps for the sleeping eye).
- `wallpaper-engine/`: the paintings and the eye as Wallpaper Engine **web** projects (Windows: open the folder in
  the Wallpaper Engine editor, or copy it into `myprojects`). Properties: max fps (+ palette and ASCII for the eye).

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
