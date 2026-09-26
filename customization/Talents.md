# Talents

If an ability is set up (see `Abilities.md`), it can be used as a talent by setting it as a talent in a unit's data (see `Units.md`).

There are two main complications: Mapping NP costs, and talents with custom stat modifications.

## Mapping NP Costs

Unit data only gives the total NP cost for a talent. To convert this into the NP cost per level in the talent, the website uses `assets/talent-np-map.js` for normal talents, and `assets/ut-np-map.js` for ultra talents. These two files work the same, but `talent-np-map.js` has an additional step that looks at what rarity a unit has (This is not required for `ut-np-map.js` because currently only UR rarity units have ultra talents).

Each rarity in `talent-np-map.js` and `ut-np-map.js` are objects, whose keys are the total NP cost for a talent, and whose value is an array with the cost per level of the talent.

## Custom Talent Stats

Most units get talents that give attack or defense. There are also talents that reduce a unit's cost or cooldown. The amount to which these talents do that is defined in `assets/talent-growth.js`. This file is an object with the following fields:

- `Defense`: The default amount to increase a unit's defense by, per level of a Defense talent.
- `Attack`: The default amount to increase a unit's attack by, per level of an Attack talent.
- `Move_Speed`: The default amount to increase a unit's movement speed by, per level of a Move Speed talent.
- `talents`: An object whose keys are specific unit IDs, and whose value is an object containing the talents that have special multipliers. The valid options for talents with special multipliers are `Attack`, `Defense`, `Cost_Down`, `Recover_Speed`, `Move_Speed`. The valid multiplier for these talents is either a single number that gets added per level, or an array with two numbers. In the array case, the first number is the value added on the first level of the talent, and the second number is the value added on every other level of the talent.
- `ultra_talents`: The same structure as `talents`, but defines ultra talents with custom stats instead of regular talents.

Note that there is no default for Cost_Down or Recover_Speed because they change for every unit.
