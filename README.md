# Niri-Setup

Personal Niri configuration for Arch Linux / CachyOS: niri, eww, rofi, the **Nocta Œil** animated wallpaper and Wallpaper Engine for the desktop, plus fish, Starship and fastfetch for the shell, all in the **Braise** palette.

Based on [niri-land](https://github.com/kianblakley/niri-land/tree/main).

## Installation

```bash
git clone https://github.com/Echeance/Niri-Setup.git
cd Niri-Setup
./install.sh
```

The script:

1. installs the packages from the official repos, then the AUR ones (`eww`, `awww`, `linux-wallpaperengine-git`, `bibata-cursor-theme-bin`) through `paru` or `yay`, and the LHDC v5 Bluetooth codec (`pipewire-lhdc-meta`, built from source; if it fails, the rest still installs);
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
| Monitors and animated wallpaper | `.local/bin/display-auto`, `nocta-eye`, `we-start`, `we-select` (Mod+B), `we-watch`, `wallpaper-output`, `.local/share/nocta-eye` |
| Widgets and menus | `.config/eww`, `.config/rofi`, `.local/bin/appdrawer` (Mod+D), `powermenu` (Mod+P), `control-center` (Mod+A, Mod+F1), `volumeosd`, `battery-status` |
| Shell | `.config/fish` (theme, abbreviations, fzf functions; type `aide`), `.config/starship.toml` |
| Terminal | `.config/kitty/custom.conf`: Braise palette, transparency, tuned for 240 Hz |
| System info | `.config/fastfetch/config.jsonc`, `.config/btop` |
| Legacy | `.config/waybar`, `.config/mako`, `swww.service`, `bgselector`, `colorwaybar` |

### Desktop widgets and control panel

The eww widgets are set like a printed plate around the eye: no boxes, no icons, just type on black. State is carried
by the lettering (active is bright italic, inactive is dimmed), with a single ember accent. Volume is a graduated dial with a needle to drag.

| Shortcut | Effect |
|---|---|
| Mod+A | the plate rises over any window: actions, Bluetooth, power profile, sound |
| Mod+F1 | poster of every niri shortcut, read live from `config.kdl` |
| Mod+Shift+A | connect or disconnect the first paired Bluetooth headset |

- **On the desktop**: time top left, batteries top right; along the bottom, a scrollable shortcut index by category,
  then Bluetooth, power and sound. Everything sits below the windows and is clickable.
- **Bluetooth**: turn it on or off, connect, disconnect, scan and pair. With a headset connected: codec, bitrate (LHDC v5, LDAC, AAC) and
  sample rate, limited to what the headset announces, and whether apps may switch it to low-quality call mode.
  WirePlumber only reads bitrate and rate at startup, so changing them reconnects the headset (about 5 s). They are
  kept in `~/.config/wireplumber/wireplumber.conf.d/60-bluetooth-quality.conf` and
  `~/.config/pipewire/pipewire.conf.d/60-bluetooth-rate.conf`. LHDC comes from
  `pipewire-lhdc-meta` (AUR), installed by `install.sh`.
- **Earbuds**: left and right battery levels for Qualcomm GAIA v3 earbuds (tested on the Moondrop EVO 2), read every
  5 minutes.
- **Notifications**: mako hides them after 6 seconds, except urgent ones.
- **Performance**: power-saver, balanced or performance (`power-profiles-daemon`), CPU and GPU temperature, RAM.
- **Sound**: volume, output choice, microphone, media controls. "Silence" hides mako notifications except the volume.
- Everything goes through `.local/bin/control-center`, which barely polls while a window covers the desktop.

### Nothing hardcoded

- **Batteries**: `battery-status` finds every battery itself: the laptop battery, USB and Bluetooth devices
  (`/sys/class/power_supply`), Razer mice and headsets (OpenRazer driver) and anything UPower knows. The eww widget
  shows one line per battery (name and percentage) and nothing when there is none.
- **Monitor**: the wallpaper output and the refresh rate are read from niri (`wallpaper-output`, `display-auto`).
- **Steam**: the Wallpaper Engine Workshop folder is found in a native, `~/.steam` or Flatpak install, or in any
  other Steam library listed in `libraryfolders.vdf`.

### Nocta Œil (default wallpaper)

An interactive ASCII eye drawn on the GPU (`.local/bin/nocta-eye`, Python + GTK4 + gtk4-layer-shell). It is the PC
port of the live wallpaper of my Nocta Android ROM and uses the same shader (`.local/share/nocta-eye/eye.agsl`).
`install.sh` makes it the default wallpaper; Mod+B still lists it first, then the Wallpaper Engine wallpapers.

- It follows the pointer over the desktop, blinks, gets bored and falls asleep (sooner between 23:00 and 06:00).
- Click the iris or rub the eye with the button held: it gets angry (veins, slit pupil, embers, glitch, then an eruption).
- Double click: shock wave. Circle the eye twice with the pointer: it gets dizzy.
- Stroke slowly above or below the eye with the button held: it is happy (little hearts).
- On a laptop that is charging: heartbeat. When you unlock (swaylock): red "power-on" scan.
- It draws 60 frames per second while something moves, 24 at rest and 8 while asleep.

### Wallpaper Engine

- `we-start` restores the last wallpaper chosen with `we-select` when niri starts (Nocta Œil if none).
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
