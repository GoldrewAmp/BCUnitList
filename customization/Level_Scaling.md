# Level Scaling

Level scaling refers to both the amount of XP needed to level up the unit at each level, and the amount of stats the unit obtains at each level.

## XP Scaling

XP scaling is controlled by `assets/unit_data/leveling_stats.csv`. It consists of `Type`, a name for the scaling that is used in `assets/unit_data/unit_costs_{X}.csv` to determine which one to use for each unit, and the numbers 1 through 60, corresponding to the amount of XP needed to reach that number from the previous level (so the value at field `30` is the XP needed to go from level 29 to level 30). Unused numbers should be blank. Note that field `1` is the XP needed to go from level 0 to level 1, which is typically 0, but can be higher if the unit needs XP to be unlocked at all.

At the top of the file are three mandatory types, `GachaRare`, `GachaSR`, and `UR`. This types are mandatory as they get used as the defaults if the unit doesn't specify what scaling to use. The default is based on the unit's rarity as follows:

- `N`: N/A, every Normal unit has a unique leveling curve.
- `EX` and `RR`: `GachaRare`
- `SR`: `GachaSR`
- `UR` and `LR`: `UR`

## Stat Scaling

By default, a unit gains 20% of their base stats per level. After a certain level depending on rarity, this gets decreased to 10%, then potentially (again dependent on rarity) down to 5%. There are also a few units who have completely custom scaling (typically paid units). Remember that this scaling is based on total level, combining regular levels and + levels into a single number.

All of this is controlled by the `statGrowth` key in `assets/settings.js`. This key corresponds to an object with three keys of its own: `rarity`, `unique`, and `P2W`.

- `rarity`: An object containing an array for each rarity. The array has one or two values. The first value represents the level where a unit of that rarity switches to 10% stats. If the rarity eventually switches again to 5% stats, this is represented by a second level in the array.
- `unique`: An object containing an array for specific unit IDs. This array acts the same as the `rarity` array, but takes priority over it.
- `P2W`: An object containing a more complex array for specific unit IDs. The array contains two-value arrays, where the first value is the level where the unit's stat scaling switches, and the second value is a multiplier, which is applied to the unit's base stats to obtain the effect leveling up has on the unit.
