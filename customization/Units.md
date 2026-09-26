# Modifying/Creating Units

There are a lot of parts that go into modifying or adding a new unit.

Basic stats, abilities, etc. are split across three files: `units_{X}.csv`, `unit_costs_{X}.csv`, and `unit_abilities_{X}.csv`. For all three files, X is the nearest multiple of 100 below the unit's ID. For example, unit 723 would use files `units_700.csv`, `unit_costs_700.csv`, and `unit_abilities_700.csv`, while unit 58 would use files `units_0.csv`, `unit_costs_0.csv`, and `unit_abilities_0.csv`. If you've reached a multiple of 100, you should copy the csv headers (the first line in the files) to new files, and then add the unit there.

## units_{X}.csv, unit_costs_{X}.csv, and unit_abilities_{X}.csv

The following are the columns in each CSV, and their valid formatting:

### units_{X}.csv

- `ID`: Should be a number between 0 and the unit count as defined in `settings.js`. The website expects a unit to be defined for every number between 0 and that unit count, so make sure you don't skip any units. The website uses the same definition for unit that the game does, so Iron Wall and Conjure Spirits count as units.
- `Rarity`: One of N, EX, RR, SR, UR, or LR. These are, hopefully self-explanatory.
- `InEN`: One of `T`, `F`. `T` means that the unit could, at some point, be obtained in the global version of the game. `F` means that the unit was only ever obtainable in a non-global version of the game (e.g. JP exclusive).
- `NF`: A string representing the name of the unit's Normal Form. If you need to include a comma, surround the name in quotes. This applies for the other form names too.
- `EF`: A string representing the name of the unit's Evolved Form. Leaving it blank indicates that the unit has no EF, but outside of Conjure Spirits, is almost never blank.
- `TF`: A string representing the name of the unit's True Form. Leaving it blank indicates that the unit has no TF.
- `UF`: A string representing the name of the unit's Ultra Form. Leaving it blank indicates that the unit has no UF.
- `LevelCapFormat`: A string representing the type of level cap format to use. The level cap determines the unit's maximum level and + level. The types are defined in `level_cap_stats.csv`. Leaving it blank indicates that the default level cap format should be used (50 + 0).
- `OrbCount`: The amount of talent orbs which can be equipped to the unit. Can be either 0, 1, or 2. Typically, a unit with talents has 1 orb slot, and units with ultra talents have 2 orb slots.
- `Talents`: A string representing a list of talents the unit has access to separated by `-` characters. Each talent in the list has two components, a name and a number, with no separation between them (e.g. `Slow10` or `Curse_Immune1`). The name is an ability, and should match the name of an image in `assets/img/ability`. The number represents the number of levels a talent has, typically 1 or 10, and rarely 5. The actual NP cost of the talent is determined by `unit_costs_{X}.csv` and `talent-np-map.js`, but you should make sure that the number of talents here and in that file are the same.
- `UltraTalents`: A string that uses the same format as the `Talents` field right before this, but describes a unit's ultra talents instead of their (regular) talents. Uses `ut-np-map.js` for the actual NP cost instead of `talent-np-map.js`.

### unit_costs_{X}.csv

- `ID`: Should be a number between 0 and the unit count as defined in `settings.js`. The website expects a unit to be defined for every number between 0 and that unit count, so make sure you don't skip any units. The website uses the same definition for unit that the game does, so Iron Wall and Conjure Spirits count as units.
- `LevelFormat`: A string representing the type of leveling format to use. The leveling format determines the amount of XP needed to level a unit up for every level from 0 to their level cap. The types are defined in `leveling_stats.csv`. Leaving it blank indicates that the default leveling format should be used. The default formats must exist in `leveling_stats.csv`, and are based on rarity as follows:
  - `N`: N/A, every Normal unit has a unique leveling curve.
  - `EX` and `RR`: `GachaRare`
  - `SR`: `GachaSR`
  - `UR` and `LR`: `UR`
- `TrueXPCost`: The amount of XP needed to unlock a unit's True Form. Should be left blank if the True Form does not need XP to unlock (e.g. unlocked upon clearing a stage).
- `TrueMaterial1`: The first material needed to unlock a unit's True Form. Should be left blank if the True Form does not require evolution materials.
- `TrueMaterialCount1`: The amount of `TrueMaterial1` needed for the True Form. Should be left blank if `TrueMaterial1` is blank.
- `TrueMaterial2`: The second material needed to unlock a unit's True Form. Should be left blank if the True Form requires less than 2 types of materials to unlock.
- `TrueMaterialCount2`: The amount of `TrueMaterial2` needed for the True Form. Should be left blank if `TrueMaterial2` is blank.
- `TrueMaterial3`: The third material needed to unlock a unit's True Form. Should be left blank if the True Form requires less than 3 types of materials to unlock.
- `TrueMaterialCount3`: The amount of `TrueMaterial3` needed for the True Form. Should be left blank if `TrueMaterial3` is blank.
- `TrueMaterial4`: The fourth material needed to unlock a unit's True Form. Should be left blank if the True Form requires less than 4 types of materials to unlock.
- `TrueMaterialCount4`: The amount of `TrueMaterial4` needed for the True Form. Should be left blank if `TrueMaterial4` is blank.
- `TrueMaterial5`: The fifth material needed to unlock a unit's True Form. Should be left blank if the True Form requires less than 5 types of materials to unlock.
- `TrueMaterialCount5`: The amount of `TrueMaterial5` needed for the True Form. Should be left blank if `TrueMaterial5` is blank.
- `TalentNP`: The amount of NP needed for each of the unit's talents as a total number, separated by `-` characters. The amount of NP is given as a total because NP costs are very standardized. The NP cost per level is determined by using `talent-np-map.js` based on the cost provided here and the unit's rarity. Should be left blank if the unit has no talents.
- `TrueXPCost`: The same as `TrueXPCost` but for an Ultra Form's XP cost.
- `TrueMaterial1`: The same as `TrueMaterial1` but for an Ultra Form's evolution materials.
- `TrueMaterialCount1`: The same as `TrueMaterialCount1` but for an Ultra Form's evolution materials.
- `TrueMaterial2`: The same as `TrueMaterial2` but for an Ultra Form's evolution materials.
- `TrueMaterialCount2`: The same as `TrueMaterialCount2` but for an Ultra Form's evolution materials.
- `TrueMaterial3`: The same as `TrueMaterial3` but for an Ultra Form's evolution materials.
- `TrueMaterialCount3`: The same as `TrueMaterialCount3` but for an Ultra Form's evolution materials.
- `TrueMaterial4`: The same as `TrueMaterial4` but for an Ultra Form's evolution materials.
- `TrueMaterialCount4`: The same as `TrueMaterialCount4` but for an Ultra Form's evolution materials.
- `TrueMaterial5`: The same as `TrueMaterial5` but for an Ultra Form's evolution materials.
- `TrueMaterialCount5`: The same as `TrueMaterialCount5` but for an Ultra Form's evolution materials.
- `TalentNP`: The amount of NP needed for each of the unit's ultra talents as a total number, separated by `-` characters. The amount of NP is given as a total because NP costs are very standardized. The NP cost per level is determined by using `ut-np-map.js` based on the cost provided here. The unit's rarity is currently ignored due to all ultra talents being exclusive to the UR rarity. Should be left blank if the unit has no ultra talents.

### unit_abilities_{X}.csv

For unit stats, use the unit's "base" stats at level 1. This means their stats without including treasures, talents, ability orbs (those blue things you get from cat capsules), etc.

- `ID`: Should be a number between 0 and the unit count as defined in `settings.js`. The website expects a unit to be defined for every number between 0 and that unit count, so make sure you don't skip any units. The website uses the same definition for unit that the game does, so Iron Wall and Conjure Spirits count as units.
- `Form`: The unit's form as a number, where 0 = NF, 1 = EF, 2 = TF, 3 = UF.
- `Cost`: The unit's EoC2 / "normal" cost. EoC2 is specified because this is the price used everywhere outside of EoC.
- `Health`: The unit's base health at level 1.
- `Damage`: The unit's base damage at level 1.
- `Range`: The unit's range, not taking into account abilities like Long Distance or Omnistrike.
- `KBCount`: The number of knockbacks the unit can take before dying. Remember that all units have at least one knockback, since the knockback while dying is counted.
- `Speed`: The unit's base movement speed.
- `Cooldown`: The unit's base cooldown before it can be sent out again.
- `HasArea`: Whether the unit is single target, or has area attack. This ignores abilities like Long Distance or Omnistrike, as well as abilities like Wave or Surge which might allow a single target unit to hit multiple enemies at once.
- `Traits`: A list of traits separated by a `-` character. Valid trait names are defined in `settings.js`.
- `Abilities`: A list of abilities separated by a `-` character. Valid ability names are any of the image names in `assets/img/ability`.
