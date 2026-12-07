# Deadlock Buff Tracker

A small HUD mod for [Deadlock](https://store.steampowered.com/app/1422450/Deadlock/) that lists the permanent buffs you collected this match while you hold **Extra Info** (Alt by default) or **HUD detail view** (Tab by default).

The list sits above the stat rows in the bottom left, grouped like Valve's stat columns into *Weapon*, *Vitality* and *Spirit*. Each row shows how often you got a buff and the total, e.g. `Weapon Damage ×2 (+6%)`.

## Features

- Counts permanent buffs from every source, including Violet's *Still Life* sketches
- Only shows buff types you actually collected
- Moves up automatically when the stat rows grow
- Starts empty every match, buffs from the hideout don't carry over
- Buff names follow your game language
- Only reads the buff messages the game already shows, no code injection

## Installation

**Deadlock Mod Manager:** install it from [GameBanana](https://gamebanana.com/mods/DEINE-ID) with one click.

**Manual:**

1. Download `hud_bufftracker.vpk` from the [latest release](../../releases/latest).
2. Rename it to the next free number, e.g. `pak05_dir.vpk` if `pak01`–`pak04` exist. Numbers must not have gaps.
3. Put it into `Deadlock/game/citadel/addons/`.
4. Make sure `game/citadel/gameinfo.gi` contains `Game citadel/addons` above `Game citadel`.

## Compatibility

The mod replaces `panorama/layout/citadel_hud_active_player_stats.xml`. Other mods that replace the same file conflict with it: only the one loaded first is used. *QOL Lock* works alongside it.

Deadlock updates that change the stat panel may require an update of this mod.

## Building from source

Requires [modlock](https://github.com/paralin/modlock).

```
modlock panorama compile -o hud_bufftracker.vpk bufftracker
```

To see what the mod counts, set `DEBUG` to `true` at the top of `bufftracker/panorama/scripts/bufftracker.js` and rebuild. The console then logs every buff message with `[BuffTracker]`.

## Known limitations

- Only buffs collected while the HUD is running are counted. After a reconnect the list starts empty.
- Totals are the plain sum of the messages. The game stacks cooldown reduction and resistances multiplicatively, so its own value can be slightly lower (e.g. 2.23% instead of 2.25%).
- Only known permanent buff types are counted. If a Deadlock update adds a new one, it shows up after the next mod update.

## License

The script, the stylesheet and all changes are licensed under [MIT](LICENSE). `citadel_hud_active_player_stats.xml` is based on Valve's original file; Valve's content remains the property of Valve Corporation. This project is not affiliated with Valve.