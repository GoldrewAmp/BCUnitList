# Traits and Subtraits

To define a trait or subtrait, add the `trait`/`subTrait` to the field with the same name in `assets/settings.js`. Because subtraits have inconsistent naming, you need to specify the name of the ability that counters the subtrait in `subTraitKillers`. If there is no ability associated with the subtrait, then add a placeholder name, since `subTrait` and `subTraitKillers` need to be the same length.

Each trait/subtrait needs an icon. The website searches for icons in `assets/img/ability`. Traits use `Target_{trait}.png` for their icon, while subtraits use the icon with the same name as their counter ability in `subTraitKillers`.

Check `Abilities.md` for information on how to make trait-specific abilities modify stats, and `Orbs.md` for information on how to create orbs that target a specific trait. Talents that add a new target trait use the ability `Target_{trait}`.
