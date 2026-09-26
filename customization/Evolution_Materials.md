# Evolution Materials

Evolution materials can be used for units in `unit_costs_{X}.csv` as long as there is an image with the same name in `assets/img/evo_mats`. `_` characters in the image name get replaced with ` ` (spaces) when displaying the evolution material name in the website.

## Upgrade Cost display

The position of evolution materials is partially hard coded, and partially modifiable. XP, NP, unfilled Talent Orb Slots, and Catseyes (the first two rows) are fixed and cannot be changed without modifying code. The remaining rows can be modified by editing `assets/cost-map.js`. This file contains a single 2D array, where each inner array represents a row of evolution materials, defined as the name of the image to use from `assets/img/evo_mats`. Blank spaces can be included by adding an empty string to the array. Arrays can have different numbers of materials in them.

Including too many materials in a single row may cause overflow issues. It's recommended to keep each row to a max of 9 materials. Current layouts are designed around having four rows. Additional rows will cause a scrollbar to appear.
