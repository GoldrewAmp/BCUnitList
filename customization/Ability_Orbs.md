# Ability Orbs and Cat God

Ability Orbs refers to the stat upgrades in the same menu as the normal cats, e.g. Study or Cat Cannon Power. Cat God refers to the entity in story chapters that floats in the background and provides mid-level power ups in exchange for catfood, not the unit obtained from CotC (and not the weird serial code unit either).

Relevant information for both is defined in `assets/settings.js`, in the field `abilities`. This field is an object with the following values:

- `abilityNames`: A list of the display names for each ability orb.
- `levelCaps`: A list of the max levels for each ability orb, in the same order as `abilityNames`.
- `plusLevelCaps`: A list of the max + level for each ability orb, in the same order as `abilityNames`.
- `costs`: An object with the following values:
  - `CGSxpAmt`: The amount of XP needed to unlock Cat God.
  - `xpAmt`: A 2D array where the outer array determines which XP scale is used, and the inner array is the XP cost of leveling up the ability orb at each level.
  - `costTypes`: A list of which XP scale from `xpAmt` to use for each ability orb, in the same order as `abilityNames`.

There should be one image called `cat_god.png` for Cat God, in `assets/img/upgrades`. There should also be images for the abilities in the same folder. Those images are called `ability_{X}.png`, where `{X}` is the index of that image in `abilityNames`.

## Modifying Stats with Ability Orbs

Currently, all stat modification due to ability orbs are hard coded.
