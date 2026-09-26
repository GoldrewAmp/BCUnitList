# Custom Sorting

The website offers a default "In-Game" sort that attempts to sort units by the order they appear in the in game unit selection screen. This order is determined by `assets/unit_data/sort_order.js`.

This file contains an object with a field for each rarity. When a table with multiple rarities uses "In-Game" sort, it sorts by rarity first, and then by their order in the in game unit selection screen.

Each rarity has two fields: `main` and `categories`. `main` just defines the order of the categories. If category *A* comes before category *B* in `main`, then any unit in category *A* will always come before any unit in category *B* in a table using this sort. Note that category is unrelated to unit categories as covered in `Categories.md`.

Each category is an ordered list of unit IDs. A unit that appears earlier in the list will come before a unit that apepars later in the list.

Adding a unit to multiple lists, or not adding a unit to any list, is undefined behavior, and may result in error messages or the unit not getting added to the table at all.

## Sorting Methodology

Ultimately, this sorting method is based on the in-game sorting method, although the pre-existing categories are named to generally represent what type of unit ends up in that category.

Generally, the two main rules are that units obtained from the same place are located next to each other, lowest ID to highest, and that seasonal gacha units are placed directly after their original version (again, lowest ID to highest).

Units in an "Unlisted" category refers to units that are not supposed to be seen in the in game unit selection screen. This, so far, is only Iron Wall Cat and Conjure Spirits.

There is no need to split categories at a certain size, that's done to make them easier to read.
