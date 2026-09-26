# Talent Orbs

Orb traits, ranks, effects, and abilities are added to the orb selection menu via `assets/orb-map.js`. This file contains several parts:

- `traits`: A list of valid traits. This list contains the names to display for each trait. The image for the trait is obtained based on the name's position in the list. By default, "Red" is the first trait, so the image for the Red trait orb should be `0.png`. Trait images are stored in `assets/img/orb/trait`. Note that there are two special orbs. `99.png` is the background used for Ability Orbs (These are the orbs with effects independent of trait, currently only obtainable in the Dojo). `999.png` is the background used for Traitless orbs, which are currently unobtainable. Note that Ability orbs using `99.png` means that you cannot have more than 99 trait types for orbs.
- `types`: A list of orb types for traited orbs. This array is specifically the display name for the type. Once again, images are stored as their index in this array.
- `encoded_types`: An "encoded" version of the `types` array that uses only `a-z`, `A-Z` and `_`. This is the name used elsewhere in the code/assets, such as when trying to give an orb stats.
- `type_mults`: An object with two fields, one for the attack multiplier given by the orb (atk), and one for the defense multiplier given by the orb (def). Each field is an object whose keys are the orb's encoded name, and whose values are an array containing the stat multiplier for each orb rank.
  - A special case here is `type_mults.atk.Attack`, which is a linear increase to attack power instead of multiplicative, instead multiplying the unit's base attack stat and adding it to their final damage. Keep in mind that base attack stat means it does not include things like talents or treasures.
- `ranks`: A list of valid ranks. Like with `traits` and `types`, these are the display names, and there should be one image per rank counting up from 0.
- `abilities`: A list of valid abilities. Once again, these are the display names, and there should be one image per ability counting up from 0.
- `encoded_abilities`: Like with `encoded_types`, this is a version of the `abilities` array that uses only `a-z`, `A-Z`, and `_`. These names are the ones that should be used when referencing this orb in code or elsewhere in assets.

The images are all stored as numbers to make saving and internal logic more efficient. This comes with the downside of needing to implement a save updater if trying to add a new trait/type/rank/ability anywhere other than the end of the array.

Note: some ability orbs do not stack with regular abilities (e.g., the Colossus Slayer orb does not stack with the Colossus Slayer ability). If the `encoded_abilities` string for an ability orb is identical to the string used for an ability, the stat calculator will prevent the orb and ability from stacking, instead choosing the single largest multiplier.

Note 2: Since there are currently no stat-based ability orbs that stack, ability orbs are not allowed to stack, instead taking the largest multiplier from the ability orbs. Trait orbs are allowed to stack.
