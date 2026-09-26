# Cat Cannon and Cat Base

Cat Base settings (Foundation / Style / Cannon) are defined in `assets/settings.js`, in the object `ototo`. This object has four fields:

- `cannon`: The max level of base cannons.
- `base`: The max level of base foundations.
- `style`: The max level of base styles.
- `names`: A list of the display names for each base type.

There should be one set of images for each name in `names`, for each index `x` in `names`, `assets/img/foundation/base_{x}.png` is the `{x}`th base cannon's image, `assets/img/foundation/base_{x}_style.png` is the `{x}`th base style's image, and `assets/img/foundation/base_{x}_foundation.png` is the `{x}`th base cannon's foundation image.
