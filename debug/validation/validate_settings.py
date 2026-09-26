import glob
import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
ABILITY_IMG_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'ability')
TREASURE_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'treasure')
FOUNDATION_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'foundation')
UPGRADES_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'upgrades')
CATEGORY_DIR = os.path.join(BASE_DIR, 'assets', 'unit_data', 'category')
LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validation_log.txt')

RARITIES = {'N', 'EX', 'RR', 'SR', 'UR', 'LR'}
TARGET_RE = re.compile(r'^Target_(.+)$')


def load_js_module(path):
    with open(path, 'r', encoding='utf-8-sig') as f:
        content = f.read()

    content = re.sub(r'^\s*const\s+\w+\s*=\s*', '', content, count=1)
    content = re.sub(r'export\s+default\s+\w+\s*;?\s*$', '', content)
    content = re.sub(r'^\s*export\s+default\s*', '', content, count=1)
    content = content.strip()
    if content.endswith(';'):
        content = content[:-1]

    try:
        return json.loads(content)
    except json.JSONDecodeError:
        pass

    fixed = re.sub(r'([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)', r'\1"\2"\3', content)
    fixed = re.sub(r",(\s*[}\]])", r"\1", fixed)
    return json.loads(fixed)


def list_png_names(dir_path):
    names = set()
    if not os.path.isdir(dir_path):
        return names
    for fname in os.listdir(dir_path):
        if fname.lower().endswith('.png'):
            names.add(os.path.splitext(fname)[0])
    return names


def parse_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def check_numbered_images(actual_names, expected_names, label):
    errors = []
    for name in sorted(expected_names - actual_names, key=lambda n: (len(n), n)):
        errors.append(f'{label}: missing image {name}.png')
    for name in sorted(actual_names - expected_names, key=lambda n: (len(n), n)):
        errors.append(f'{label}: unexpected image {name}.png')
    return errors


class SettingsValidator:
    def __init__(self):
        self.errors = []
        self.settings = load_js_module(SETTINGS_PATH)
        self.unit_count = self.settings.get('unitCount')
        self.ability_names = list_png_names(ABILITY_IMG_DIR)

    def error(self, msg):
        self.errors.append(msg)

    def is_valid_ability(self, name):
        return name in self.ability_names

    def run(self):
        self.check_traits()
        self.check_skip_images()
        self.check_ability_groupings()
        self.check_chapters()
        self.check_ototo()
        self.check_abilities()
        self.check_category_types()
        self.check_sub_traits()
        self.check_targetting_abilities()
        self.check_stat_growth()
        self.check_trait_effect_mult()
        self.check_sub_trait_effect_mult()
        return self.errors

    def check_traits(self):
        traits = self.settings.get('traits', [])
        expected_targets = {f'Target_{t}' for t in traits}
        actual_targets = {name for name in self.ability_names if TARGET_RE.fullmatch(name)}

        for name in sorted(expected_targets - actual_targets):
            self.error(f'SETTINGS.traits: missing image assets/img/ability/{name}.png')
        for name in sorted(actual_targets - expected_targets):
            self.error(f'SETTINGS.traits: unexpected image assets/img/ability/{name}.png with no matching trait')

    def check_skip_images(self):
        skip_images = self.settings.get('skipImages', [])
        seen = set()
        for value in skip_images:
            uid = parse_int(value)
            if uid is None or not (0 <= uid <= self.unit_count):
                self.error(f'SETTINGS.skipImages: {value!r} is not a valid unit ID')
                continue
            if uid in seen:
                self.error(f'SETTINGS.skipImages: duplicate entry {uid}')
            seen.add(uid)

    def check_ability_groupings(self):
        groupings = self.settings.get('abilityGroupings', [])
        flattened = []
        self.flatten_into(groupings, flattened)

        expected = {name for name in self.ability_names if not TARGET_RE.fullmatch(name)}
        actual = set(flattened)

        for name in sorted(expected - actual):
            self.error(f'SETTINGS.abilityGroupings: missing {name!r}')
        for name in sorted(actual - expected):
            self.error(f'SETTINGS.abilityGroupings: unexpected entry {name!r} with no matching ability image')

    def flatten_into(self, value, result):
        if isinstance(value, dict):
            for v in value.values():
                self.flatten_into(v, result)
        elif isinstance(value, list):
            for v in value:
                self.flatten_into(v, result)
        else:
            result.append(value)

    def check_chapters(self):
        chapters = self.settings.get('chapters', {})
        expected_images = {'bronze', 'silver', 'gold'}

        for key, chapter in chapters.items():
            label = f'SETTINGS.chapters.{key}'
            if not isinstance(chapter.get('name'), str):
                self.error(f'{label}.name must be a string')
            if not is_int(chapter.get('numberChapters')):
                self.error(f'{label}.numberChapters must be an integer')

            treasure_names = chapter.get('treasureNames', [])
            treasure_part_count = chapter.get('treasurePartCount', [])
            if not isinstance(treasure_names, list):
                self.error(f'{label}.treasureNames must be a list')
                treasure_names = []
            if not isinstance(treasure_part_count, list):
                self.error(f'{label}.treasurePartCount must be a list')
            elif len(treasure_part_count) != len(treasure_names):
                self.error(f'{label}.treasurePartCount length ({len(treasure_part_count)}) does not match treasureNames length ({len(treasure_names)})')

            for i in range(len(treasure_names)):
                expected_images.add(f'{key}_{i}')

        errors = check_numbered_images(list_png_names(TREASURE_DIR), expected_images, 'SETTINGS.chapters (assets/img/treasure)')
        self.errors.extend(errors)

    def check_ototo(self):
        ototo = self.settings.get('ototo', {})
        for field in ('cannon', 'base', 'style'):
            value = ototo.get(field)
            if not is_int(value) or value <= 0:
                self.error(f'SETTINGS.ototo.{field} must be a positive integer')

        names = ototo.get('names', [])
        if not isinstance(names, list) or not all(isinstance(n, str) for n in names):
            self.error('SETTINGS.ototo.names must be an array of strings')
            names = []

        expected = set()
        for i in range(1, len(names) + 1):
            expected.add(f'base_{i}')
            expected.add(f'base_{i}_style')
            expected.add(f'base_{i}_foundation')

        self.errors.extend(check_numbered_images(list_png_names(FOUNDATION_DIR), expected, 'SETTINGS.ototo (assets/img/foundation)'))

    def check_abilities(self):
        abilities = self.settings.get('abilities', {})
        ability_names = abilities.get('abilityNames', [])
        level_caps = abilities.get('levelCaps', [])
        plus_level_caps = abilities.get('plusLevelCaps', [])
        costs = abilities.get('costs', {})
        cost_types = costs.get('costTypes', []) if isinstance(costs, dict) else []

        lengths = {
            'abilityNames': len(ability_names) if isinstance(ability_names, list) else None,
            'levelCaps': len(level_caps) if isinstance(level_caps, list) else None,
            'plusLevelCaps': len(plus_level_caps) if isinstance(plus_level_caps, list) else None,
            'costs.costTypes': len(cost_types) if isinstance(cost_types, list) else None,
        }
        distinct_lengths = {v for v in lengths.values() if v is not None}
        if len(distinct_lengths) > 1:
            self.error(f'SETTINGS.abilities: abilityNames/levelCaps/plusLevelCaps/costs.costTypes have mismatched lengths: {lengths}')

        for i, cap in enumerate(level_caps):
            if not is_int(cap) or not (0 <= cap <= 20):
                self.error(f'SETTINGS.abilities.levelCaps[{i}] must be an integer between 0 and 20')

        for i, cap in enumerate(plus_level_caps):
            if not is_number(cap):
                self.error(f'SETTINGS.abilities.plusLevelCaps[{i}] must be a number')

        if not isinstance(costs, dict):
            self.error('SETTINGS.abilities.costs must be an object')
        else:
            cgs_xp_amt = costs.get('CGSxpAmt')
            if not is_int(cgs_xp_amt) or cgs_xp_amt < 0:
                self.error('SETTINGS.abilities.costs.CGSxpAmt must be a non-negative integer')

            xp_amt = costs.get('xpAmt', [])
            if not isinstance(xp_amt, list) or not all(isinstance(row, list) for row in xp_amt):
                self.error('SETTINGS.abilities.costs.xpAmt must be a 2D array')
                xp_amt = []
            else:
                for i, row in enumerate(xp_amt):
                    for j, v in enumerate(row):
                        if not is_int(v) or v < 0:
                            self.error(f'SETTINGS.abilities.costs.xpAmt[{i}][{j}] must be a non-negative integer')

            if not isinstance(cost_types, list) or not all(is_number(v) for v in cost_types):
                self.error('SETTINGS.abilities.costs.costTypes must be an array of numbers')
            else:
                for i, ct in enumerate(cost_types):
                    idx = parse_int(ct)
                    if idx is None or not (0 <= idx < len(xp_amt)):
                        self.error(f'SETTINGS.abilities.costs.costTypes[{i}] ({ct!r}) is not a valid index into costs.xpAmt')
                        continue
                    if i < len(level_caps) and is_int(level_caps[i]):
                        if len(xp_amt[idx]) < level_caps[i]:
                            self.error(f'SETTINGS.abilities.costs.xpAmt[{idx}] has {len(xp_amt[idx])} entries, needs at least {level_caps[i]} for levelCaps[{i}]')

        n = lengths['abilityNames'] or 0
        expected = {f'ability_{i}' for i in range(n)} | {'cat_god'}
        self.errors.extend(check_numbered_images(list_png_names(UPGRADES_DIR), expected, 'SETTINGS.abilities (assets/img/upgrades)'))

    def check_category_types(self):
        category_types = self.settings.get('categoryTypes', [])
        expected_files = {f'{name}.json' for name in category_types}
        actual_files = set()
        if os.path.isdir(CATEGORY_DIR):
            actual_files = {f for f in os.listdir(CATEGORY_DIR) if f.lower().endswith('.json')}

        for fname in sorted(expected_files - actual_files):
            self.error(f'SETTINGS.categoryTypes: missing file assets/unit_data/category/{fname}')
        for fname in sorted(actual_files - expected_files):
            self.error(f'SETTINGS.categoryTypes: unexpected file assets/unit_data/category/{fname}')

        for name in category_types:
            path = os.path.join(CATEGORY_DIR, f'{name}.json')
            if not os.path.isfile(path):
                continue
            try:
                with open(path, 'r', encoding='utf-8-sig') as f:
                    json.load(f)
            except json.JSONDecodeError as e:
                self.error(f'SETTINGS.categoryTypes: {name}.json is not valid JSON ({e})')

    def check_sub_traits(self):
        sub_traits = self.settings.get('subTraits', [])
        sub_trait_killers = self.settings.get('subTraitKillers', [])

        if len(sub_traits) != len(sub_trait_killers):
            self.error(f'SETTINGS.subTraits length ({len(sub_traits)}) does not match subTraitKillers length ({len(sub_trait_killers)})')

        for i, killer in enumerate(sub_trait_killers):
            if not self.is_valid_ability(killer):
                self.error(f'SETTINGS.subTraitKillers[{i}] ({killer!r}) is not a valid ability')

    def check_targetting_abilities(self):
        for i, ability in enumerate(self.settings.get('targettingAbilities', [])):
            if not self.is_valid_ability(ability):
                self.error(f'SETTINGS.targettingAbilities[{i}] ({ability!r}) is not a valid ability')

    def check_growth_pair(self, value, label):
        if not isinstance(value, list) or not (1 <= len(value) <= 2):
            self.error(f'{label} must be an array of 1 or 2 non-negative integers')
            return
        if not all(is_int(v) and v >= 0 for v in value):
            self.error(f'{label} entries must be non-negative integers')
            return
        if len(value) == 2 and value[1] <= value[0]:
            self.error(f'{label}: second value ({value[1]}) must be larger than first ({value[0]})')

    def check_growth_p2w(self, value, label):
        if not isinstance(value, list):
            self.error(f'{label} must be a 2D array')
            return
        max_first = None
        for i, pair in enumerate(value):
            if not isinstance(pair, list) or len(pair) != 2:
                self.error(f'{label}[{i}] must be an array of two entries')
                continue
            first, second = pair
            if not is_int(first) or first < 0:
                self.error(f'{label}[{i}][0] must be a non-negative integer')
            elif max_first is not None and first <= max_first:
                self.error(f'{label}[{i}][0] ({first}) must be larger than all previous first values ({max_first})')
            else:
                max_first = first if max_first is None else max(max_first, first)
            if not is_number(second) or second < 0:
                self.error(f'{label}[{i}][1] must be a non-negative number')

    def check_stat_growth(self):
        growth = self.settings.get('statGrowth', {})

        rarity_data = growth.get('rarity', {})
        for r in RARITIES:
            if r not in rarity_data:
                self.error(f'SETTINGS.statGrowth.rarity is missing entry for rarity {r!r}')
        for key, value in rarity_data.items():
            if key not in RARITIES:
                self.error(f'SETTINGS.statGrowth.rarity has unknown rarity key {key!r}')
            self.check_growth_pair(value, f'SETTINGS.statGrowth.rarity.{key}')

        unique_data = growth.get('unique', {})
        unique_ids = set()
        for key, value in unique_data.items():
            uid = parse_int(key)
            if uid is None or not (0 <= uid <= self.unit_count):
                self.error(f'SETTINGS.statGrowth.unique: {key!r} is not a valid unit ID')
            else:
                unique_ids.add(uid)
            self.check_growth_pair(value, f'SETTINGS.statGrowth.unique.{key}')

        p2w_data = growth.get('P2W', {})
        for key, value in p2w_data.items():
            uid = parse_int(key)
            if uid is None or not (0 <= uid <= self.unit_count):
                self.error(f'SETTINGS.statGrowth.P2W: {key!r} is not a valid unit ID')
            elif uid in unique_ids:
                self.error(f'SETTINGS.statGrowth.P2W: unit {uid} also appears in statGrowth.unique')
            self.check_growth_p2w(value, f'SETTINGS.statGrowth.P2W.{key}')

    def check_trait_effect_mult(self):
        tem = self.settings.get('traitEffectMult', {})

        for section in ('atk', 'def'):
            data = tem.get(section, {})
            for key, value in data.items():
                if not self.is_valid_ability(key):
                    self.error(f'SETTINGS.traitEffectMult.{section}: {key!r} is not a valid ability')
                if not isinstance(value, list) or len(value) != 2 or not all(is_number(v) for v in value):
                    self.error(f'SETTINGS.traitEffectMult.{section}.{key} must be an array of two numbers')

        chapters = self.settings.get('chapters', {})
        traits = set(self.settings.get('traits', []))
        trait_data = tem.get('trait', {})
        for key, value in trait_data.items():
            if key not in traits:
                self.error(f'SETTINGS.traitEffectMult.trait: {key!r} is not a valid trait')
            if not isinstance(value, list) or len(value) != 2 or not all(isinstance(v, str) for v in value):
                self.error(f'SETTINGS.traitEffectMult.trait.{key} must be an array of two strings')
                continue
            treasure_name, chapter_key = value
            chapter = chapters.get(chapter_key)
            if chapter is None:
                self.error(f'SETTINGS.traitEffectMult.trait.{key}: {chapter_key!r} is not a valid chapters key')
            elif treasure_name not in chapter.get('treasureNames', []):
                self.error(f'SETTINGS.traitEffectMult.trait.{key}: {treasure_name!r} is not in chapters.{chapter_key}.treasureNames')

    def check_sub_trait_effect_mult(self):
        stem = self.settings.get('subTraitEffectMult', {})
        expected_keys = set(self.settings.get('subTraitKillers', []))

        for section in ('atk', 'def'):
            data = stem.get(section, {})
            actual_keys = set(data.keys())
            for key in sorted(expected_keys - actual_keys):
                self.error(f'SETTINGS.subTraitEffectMult.{section}: missing entry for {key!r}')
            for key in sorted(actual_keys - expected_keys):
                self.error(f'SETTINGS.subTraitEffectMult.{section}: unexpected entry for {key!r}')
            for key, value in data.items():
                if not is_number(value):
                    self.error(f'SETTINGS.subTraitEffectMult.{section}.{key} must be a number')


if __name__ == '__main__':
    validator = SettingsValidator()
    errors = validator.run()

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if errors:
            for e in errors:
                f.write(e + '\n')
            f.write(f'{len(errors)} error(s) found.\n')
        else:
            f.write('SETTINGS is valid.\n')

    if errors:
        for e in errors:
            print(e)
        print(f'{len(errors)} error(s) found.')
    else:
        print('SETTINGS is valid.')
    print(f'Log written to {LOG_PATH}')