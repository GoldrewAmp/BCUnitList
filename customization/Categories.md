# Custom Default Categories

The website already allows for defining custom categories, this is for adding new default categories.

The default categories are defined in `assets/unit_data/category`. This folder contains a list of category groups/super-categories. In the website, entire super-categories can be hidden/shown at the same time, and it's also much easier to find a specific category from within a super-category than from a list of every category.

Each super-category is a JSON file containing a single object. The object's keys are the name of regular categories, and its values are either a number, representing a unit's ID, or an array containing two strings. The first value in the array represents the name of the super-category to search, and the second value represents the name of a category within that super-category. When determining which units are in a category, if one of these arrays is found, the website includes all units inside the referenced category. This can be recursive, but cannot be self-recursive. It is invalid for a category to contain itself as a category, even indirectly.

The name of every super-category file must be included in `assets/settings.js` in the array `categoryTypes`.
