# Level Caps

By default, a unit can be leveled to 50 + 0 (This is shorthand for level 50 with 0 plus levels). You can customize this by defining a custom level cap, and then setting that cap on the unit in `assets/unit_data/units_{X}.csv` (see Units.md).

To define a custom level cap, add a new entry to `assets/unit_data/level_cap_stats.csv`. This CSV has three fields, `Type`, `MaxLevel`, and `MaxPlusLevel`.

- `Type`: A name for the level cap. This must be unique from the other level cap names.
- `MaxLevel`: The maximum normal level of the unit, including Catseyes. Generally, this is 50 for non UR rarity units, and 60 for UR rarity units.
- `MaxPlusLevel`: The maximum amount of plus levels for the unit. Generally, this is 0 unless there is some sort of gacha used to obtain the unit.
