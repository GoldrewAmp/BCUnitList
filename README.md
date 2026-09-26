# BCUnitList

A site for tracking the units and upgrades obtained in the mobile game The Battle Cats (Mainly targets the EN version, but includes units from other versions of the game).

## Features

- View a list of units in the game
  - Customize the values of the units (level, talents, ORB, etc.)
- View a specific unit
- View units by categories
  - e.g. only Gacha rare units, or only units that evolve from ancient eggs
- View the materials needed to level up and evolve units
- Filter units by various properties
  - Including a filter for "Unit exists"!
- Customize lists and behaviors via the settings
  - Wow, very exciting

Check it out at [https://goldrewamp.github.io/BCUnitList/](https://goldrewamp.github.io/BCUnitList/)

## Updating data

There used to be a section here about how to manually add new units/abilities/traits/etc. I've moved that to its own folder with instructions specific to what you're trying to add. Check the customization folder for instructions on what is and is not supported.

I've also created several `.py` files that can be used to validate any updated data. Be careful when running `compare_to_wiki.py`, as it communicates with [battlecats.miraheze.org](https://battlecats.miraheze.org/wiki/Battle_Cats_Wiki) (Also note that the wiki is not always right, although I've tried to submit updates for any errors I've found in the past).

## Disclaimer

All data and images from The Battle Cats, as well as the name, brand, and any other related content, belong to PONOS Corporation. I do not make any claim of ownership for anything contained in the /assets/ folder, or any other material originally created by PONOS in the repository.

## Sources/Further Credits

<https://battlecats.miraheze.org/wiki/Battle_Cats_Wiki>

<https://thanksfeanor.pythonanywhere.com/xpcurves>

<https://mygamatoto.com>

<https://github.com/battlecatsinfo/battlecatsinfo.github.io>

<https://github.com/battlecatsultimate/BCU-java-PC> (BCU)

## Planned Features

- Mobile/vertical orientation support, better support in general for a variety of browsers and screen sizes
