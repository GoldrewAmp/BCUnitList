# Assets Folder Layout

This file describes each file that should exist in the assets folder and explains what they do. Note that All `.js` files here are just JSON files made into JavaScript just so that I can be lazy with importing them. This is bad code, and you should be cautious when adding data you got from third parties in case they try to run JavaScript in there without you noticing.

## assets

- `img`: A subfolder containing all images for the website
- `unit_data`: A subfolder containing all data specific to individual units
- `orb-map.js`: A file that controls the traits and abilities that can be given to orbs.
- `random-splash.js`: A file that controls the messages the home screen cat can give.
- `settings.js`: A very important file that controls many settings and miscellaneous data throughout the website.
- `talent-growth.js`: A file that determines the amount of stats given by stat talents.
- `talent-np-map.js`: A file that maps total NP costs for a talent to the amount each level in that talent costs.
- `ut-np-map.js`: A file that maps total NP costs for an ultra talent to the amount each level in that talent costs.

## img

- `ability`: A folder containing the images for all unit abilities **and the trait icons** (The trait icons use the same image as the Target_{Trait} abilities). Note that abilities in this folder should use the exact same spelling and capitalization as in the unit data CSVs. The website automatically converts `_` characters to ` ` (spaces).
- `evo_mats`: A folder containing the images for all unit evolution materials. It also contains the images for the XP and NP text and Catseyes. Similar to the ability names, the names of images in this folder should exactly match the material names in the unit costs csvs, and `_` are converted to ` ` (spaces).
- `foundation`: A folder containing all cat base and cat cannon parts. These images should be the same size, with the part being positioned within the image to line up when overlaid.
- `home-tutorial`: A folder containing the images used in the home page tutorial.
- `orb`: A folder containing the parts that make up orb icons.
- `treasure`: A folder containing the images of the treasures obtained as part of story chapters.
- `unit_icon`: A folder containing the icon for every unit and every form in the game. Images should be named `ID_Form.png`, where ID is the unit's ID, and Form is the unit's form, with 0 = Normal, 1 = Evolved, 2 = True, and 3 = Ultra. Also contains `unknown.png` which represents the icon for a unit who lacks an official in game icon.
- `upgrades`: A folder containing the icons for ability orbs and Cat God (the one you can buy powerups from with Catfood, not the normal unit).
- `active_altar.png`: An image of the Aku Altar, active. Used in the cat base menu to indicate that the user has not beaten the Aku Realms.
- `cat.svg`: A vectorized image of the Basic Cat unit, used on the home page as a reference to the base game.
- `empty_unit.png`: An image of an unknown cat. Used when a unit's ID is unknown.
- `fav-empty.png`: An empty star, used for the favorite selection in the unit tables.
- `fav-full.png`: A filled in star, used for the favorite selection in the unit tables.
- `inactive-altar.png`: An image of the Aku Altar, inactive. Used in the cat base menu to indicate that the user has beaten the Aku Realms.

## unit_data

- `category`: A folder containing several JSON files. Each file defines several categories, which are a collection of similar units. This gets used in the Categories and Upgrade Costs tabs of the website, and is intended to make finding certain groups of units easier.
- `level_cap_stats.csv`: A file used to define custom level caps for units who can't be levelled up to level 30, or who have + levels.
- `leveling_stats.csv`: A file used to define the amount of EXP needed to level up a unit at each level.
- `sort_order.js`: A file used to define the position of units in the unit tables.
- `unit_abilities_{X}.csv`: A file which defines the stats and default abilities of a unit with ID in the range [X, X + 99].
- `unit_costs_{X}.csv`: A file which defines the amount of XP, NP, and evolution materials needed for a unit's true form, talents, etc. Each file contains units with ID in the range [X, X + 99].
- `units_{X}.csv`: A file which defines basic information about units with ID in the range [X, X + 99]. Information such as the unit's name, rarity, etc.
