# Treasures & Story Chapters

Treasures are defined per story chapter, inside of `assets/settings.js` in the `chapters` field. This field has one entry per chapter, whose key should be an abbreviation or shorthand for the chapter, and whose value is an object with the following fields:

- `name`: The full name of the chapter.
- `treasureNames`: The full names of each treasure in the chapter, in the order they are short in the in-game treasure menu.
- `treasurePartCount`: The number of levels which contain a piece of the treasure for each treasure, in the same order as `treasureNames`.
- `numberChapters`: The number of parts within the main chapter. Usually 3 unless a chapter was just released.

Images for the treasures are stored in `assets/img/treasure`. Treasure images are named `{shorthand}_{index}.png`, where `{shorthand}` is the abbreviation or shorthand that serves as the key for the chapter object inside the `chapters` field, and `{index}` is the index of the treasure in `treasureNames`.

## Modifying stats with treasures

The effect of EoC treasures on stats is hard coded, because the stats they modify are too fundamental to unit stats as a whole.

The effect of treasures that buff trait-specific abilities can be implemented as part of the `traitEffectMult` field inside `assets/settings.js`. This field is an object with a field of its own called `trait`. `trait` is an object whose keys are trait (not subtrait) names, and whose values are an array. This array contains the name of a treasure, and the name of the shorthand/abbreviated chapter name which serves as the chapter's key in `chapters`.

Note that a majority of the anti-Alien treasures are not included in `traitEffectMult` because they actually reduce enemy stats rather than buffing unit's stats.
