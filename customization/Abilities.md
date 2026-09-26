# Abilities

Abilities here refers to the various powers units have outside of their raw stats. This includes trait-specific, such as Strong and Tough, general abilities, such as Wave and Surge, resistances and immunities, and range modifiers (Long Distance, Omnistrike, etc.)

## Creating abilities

If an ability doesn't impact a unit's stats directly, you can add it simply by adding the ability's icon to `assets/img/ability`, using the name you want displayed (`_` gets replaced with ` ` (space) when displaying the name). As long as the icon exists, its name can be used in any of the unit CSVs to give a unit that ability, or a talent of that ability.

Units make a distinction between abilities that modify their range or attack region, and other abilities. The list of abilities that have this effect are defined in `assets/settings.js`, in the list `targettingAbilities`.

## Making abilities modify stats

Stat calculations on this website are not the primary focus, which is why only direct modifications to stats are shown and calculated. You can set these direct modifications to stats via `assets/settings.js`, using the fields `traitEffectMult` and `subTraitEffectMult`.

Both fields have an `atk` field for setting attack multipliers and a `def` field for setting defense multipliers. `traitEffectMult` also has a `trait` field, but that is used for treasures (more detail in `Treasures.md`).

Both `atk` and `def` are an object whose keys are a valid ability name. In `traitEffectMult`, the values are an array with two values. The first value is the multiplier given by the ability with no treasures. The second value is the additive increase to the multiplier with all treasures. The website automatically interpolates the multiplier for only partial treasure completion.

For `subTraitEffectMult`, the value is a single value. This is because there are no treasures that boost sub-trait multipliers.

## Ability sorting

The position of abilities in the unit search menu is based on `assets/settings.js`, specifically the `abilityGroupings` array. This is a 2D array, where each inner array defines a row of abilities, and the outer array orders the rows vertically. The rows are mainly used to split up the abilities by general function to make it easier to find them. Keep in mind that `Target_{trait}` abilities are not included, as there is already a separate trait target filter that takes those abilities into account.
