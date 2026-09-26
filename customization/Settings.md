# Settings

Most settings are used elsewhere. This page describes the settings that are more relevant to the website as a whole rather than any specific information on the website. All of the settings here are in `assets/settings.js`.

## unitCount

Determines the number of units that exist. It is very important that this number is accurate. If it is too low, the website will ignore unit data for higher units, and if it is too high, the website will error because it's looking for unit data that doesn't exist.

## skipImages

skipImages is an array of unit IDs. It is used for units who do not have a unit icon (mainly Conjure Spirits), telling the website to use `assets/img/unit_icon/unknown.png` instead.

## version and gameVersion

Version refers to the website version. It should strictly increase, so that saves can be updated if there is a breaking change.

gameVersion refers to the most recently included game update.

## maxLoadoutNameLength

Determines the maximum number of characters in a unit loadout name on the website. Limited because it is possible to create an unlimited number of loadouts, which can quickly bloat save size if too many characters are used.
