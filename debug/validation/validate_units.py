import csv
import glob
import json
import os
import re
from collections import defaultdict

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validation_log.txt')
UNIT_DATA_DIR = os.path.join(BASE_DIR, 'assets', 'unit_data')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
EVO_MATS_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'evo_mats')
ABILITY_IMG_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'ability')
TALENT_NP_PATH = os.path.join(BASE_DIR, 'assets', 'talent-np-map.js')
UT_NP_PATH = os.path.join(BASE_DIR, 'assets', 'ut-np-map.js')
TALENT_GROWTH_PATH = os.path.join(BASE_DIR, 'assets', 'talent-growth.js')
LEVEL_CAP_STATS_PATH = os.path.join(UNIT_DATA_DIR, 'level_cap_stats.csv')
LEVELING_STATS_PATH = os.path.join(UNIT_DATA_DIR, 'leveling_stats.csv')


RARITIES = {'N', 'EX', 'RR', 'SR', 'UR', 'LR'}
TRUE_XP_COST_BY_RARITY = {'UR': {1000000}, 'SR': {500000}, 'RR': {200000}, 'EX': {200000, 500000, 1000000}, 'LR': {3000000}}
TRUE_XP_COST_OVERRIDES = {173: 200000, 213: 20000, 248: 20000, 472: 1000000}
SUMMON_EXCEPTION_IDS = {339}
ULTRA_XP_COST = 2000000
FORM_FIELDS = ['NF', 'EF', 'TF', 'UF']
COOLDOWN_RE = re.compile(r'^\d+(\.\d{1,2})?$')
TALENT_RE = re.compile(r'^([A-Za-z0-9_]+?)(\d+)$')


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


def load_csv(path):
    with open(path, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def load_types(path):
    return {row['Type'] for row in load_csv(path) if row.get('Type')}


def list_png_names(dir_path):
    names = set()
    if not os.path.isdir(dir_path):
        return names
    for fname in os.listdir(dir_path):
        if fname.lower().endswith('.png'):
            names.add(os.path.splitext(fname)[0])
    return names


def numbered_files(prefix):
    pattern = os.path.join(UNIT_DATA_DIR, f'{prefix}_*.csv')
    results = []
    for path in glob.glob(pattern):
        match = re.search(rf'{prefix}_(\d+)\.csv$', os.path.basename(path))
        if match:
            results.append((int(match.group(1)), path))
    results.sort()
    return results


def parse_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def extract_talent_abilities(talent_string):
    abilities = set()
    for talent in [t for t in talent_string.split('-') if t]:
        match = TALENT_RE.fullmatch(talent)
        if match:
            abilities.add(match.group(1))
    return abilities


class UnitValidator:
    def __init__(self):
        self.errors = []
        settings = load_js_module(SETTINGS_PATH)
        self.unit_count = settings['unitCount']
        self.traits = set(settings.get('traits', []))
        self.level_cap_types = load_types(LEVEL_CAP_STATS_PATH)
        self.leveling_types = load_types(LEVELING_STATS_PATH)
        self.talent_map = load_js_module(TALENT_NP_PATH)
        self.ultra_talent_map = load_js_module(UT_NP_PATH)
        self.evo_mat_names = list_png_names(EVO_MATS_DIR)
        self.ability_names = list_png_names(ABILITY_IMG_DIR)
        self.units_by_id = {}
        self.costs_by_id = {}
        self.abilities_by_id = defaultdict(dict)

    def error(self, msg):
        self.errors.append(msg)

    def check_material_png(self, value):
        return value in self.evo_mat_names

    def is_valid_ability(self, name):
        return name in self.ability_names

    def check_ability_name(self, name, context, field_label):
        if name not in self.ability_names:
            self.error(f'{context}: {field_label} {name!r} has no matching png in assets/img/ability')

    def load_id_keyed_csv(self, prefix):
        records = {}
        for x, path in numbered_files(prefix):
            label = os.path.basename(path)
            prev_id = None
            for row in load_csv(path):
                uid = parse_int(row.get('ID'))
                if uid is None:
                    self.error(f'{label}: non-numeric ID {row.get("ID")!r}')
                    continue
                if not (0 <= uid <= self.unit_count):
                    self.error(f'{label}: ID {uid} out of range 0-{self.unit_count}')
                if not (x <= uid <= x + 99):
                    self.error(f'{label}: ID {uid} outside file range {x}-{x + 99}')
                if prev_id is not None and uid < prev_id:
                    self.error(f'{label}: ID {uid} out of ascending order after {prev_id}')
                prev_id = uid
                if uid in records:
                    self.error(f'{label}: duplicate ID {uid}')
                records[uid] = row
        return records

    def load_abilities(self):
        records = defaultdict(dict)
        for x, path in numbered_files('unit_abilities'):
            label = os.path.basename(path)
            prev_key = None
            for row in load_csv(path):
                uid = parse_int(row.get('ID'))
                form = parse_int(row.get('Form'))
                if uid is None:
                    self.error(f'{label}: non-numeric ID {row.get("ID")!r}')
                    continue
                if not (0 <= uid <= self.unit_count):
                    self.error(f'{label}: ID {uid} out of range 0-{self.unit_count}')
                if not (x <= uid <= x + 99):
                    self.error(f'{label}: ID {uid} outside file range {x}-{x + 99}')
                if form is None or not (0 <= form <= 3):
                    self.error(f'{label}: ID {uid} has invalid Form {row.get("Form")!r}')
                    continue
                key = (uid, form)
                if prev_key is not None and key <= prev_key:
                    self.error(f'{label}: row {key} is not sorted after {prev_key} (expected ID then Form ascending)')
                prev_key = key
                if form in records[uid]:
                    self.error(f'{label}: duplicate entry for (ID={uid}, Form={form})')
                records[uid][form] = row
        return records

    def run(self):
        self.units_by_id = self.load_id_keyed_csv('units')
        self.costs_by_id = self.load_id_keyed_csv('unit_costs')
        self.abilities_by_id = self.load_abilities()

        for uid in range(self.unit_count + 1):
            if uid not in self.units_by_id:
                self.error(f'unit {uid}: missing from units file')
            if uid not in self.costs_by_id:
                self.error(f'unit {uid}: missing from unit_costs file')
            if not self.abilities_by_id.get(uid):
                self.error(f'unit {uid}: missing from unit_abilities file')

        for uid in sorted(self.units_by_id):
            self.validate_unit(uid, self.units_by_id[uid])
        for uid in sorted(self.costs_by_id):
            self.validate_cost(uid, self.costs_by_id[uid])

        self.validate_talent_growth()

        return self.errors

    def validate_unit(self, uid, row):
        context = f'unit {uid}'
        rarity = row.get('Rarity')
        if rarity not in RARITIES:
            self.error(f'{context}: invalid Rarity {rarity!r}')

        in_en = row.get('InEN')
        if in_en not in ('Y', 'N'):
            self.error(f'{context}: invalid InEN {in_en!r}')

        level_cap_format = row.get('LevelCapFormat', '')
        if level_cap_format and level_cap_format not in self.level_cap_types:
            self.error(f'{context}: invalid LevelCapFormat {level_cap_format!r}')
        is_summon = level_cap_format == 'Summon'

        nf, ef, tf, uf = (row.get(field, '') for field in FORM_FIELDS)

        if not nf:
            self.error(f'{context}: NF must not be empty')
        elif is_summon and uid not in SUMMON_EXCEPTION_IDS:
            match = re.fullmatch(r'Summon \((.+)\)', nf)
            if not match:
                self.error(f'{context}: Summon unit NF {nf!r} must match "Summon (U_NAME)"')
            else:
                self.validate_summon_source(uid, match.group(1))

        if is_summon:
            if ef:
                self.error(f'{context}: EF must be blank for Summon unit')
        elif level_cap_format == 'Cheating':
            pass
        elif not ef:
            self.error(f'{context}: EF must not be empty')

        talents = row.get('Talents', '')
        ultra_talents = row.get('UltraTalents', '')
        orb_count = parse_int(row.get('OrbCount'))

        if is_summon and tf:
            self.error(f'{context}: TF must be empty for Summon unit')
        needs_tf = bool(talents) or bool(ultra_talents) or bool(orb_count)
        if needs_tf and not tf:
            self.error(f'{context}: TF must not be empty (Talents/UltraTalents/OrbCount present)')

        if is_summon and uf:
            self.error(f'{context}: UF must be empty for Summon unit')

        if orb_count is None:
            self.error(f'{context}: OrbCount must be an integer')
        else:
            expected_orb = 2 if ultra_talents else (1 if talents else 0)
            if orb_count != expected_orb:
                self.error(f'{context}: OrbCount {orb_count} does not match expected {expected_orb}')

        if talents and not tf:
            self.error(f'{context}: Talents present but TF is empty')
        if ultra_talents:
            if not tf:
                self.error(f'{context}: UltraTalents present but TF is empty')
            if not talents:
                self.error(f'{context}: UltraTalents present but Talents is empty')
            if rarity != 'UR':
                self.error(f'{context}: UltraTalents present but Rarity is not UR')

        cost_row = self.costs_by_id.get(uid)
        if talents:
            self.validate_talent_string(uid, talents, rarity, self.talent_map, cost_row, 'TalentNP', is_ultra=False)
        if ultra_talents:
            self.validate_talent_string(uid, ultra_talents, rarity, self.ultra_talent_map, cost_row, 'UltraTalentNP', is_ultra=True)

        forms = {0: nf, 1: ef, 2: tf, 3: uf}
        is_summon_for_stats = is_summon and uid not in SUMMON_EXCEPTION_IDS
        for form_idx, value in forms.items():
            ability_row = self.abilities_by_id.get(uid, {}).get(form_idx)
            if value and ability_row is None:
                self.error(f'{context}: form {form_idx} ({FORM_FIELDS[form_idx]}={value!r}) missing in unit_abilities')
            if not value and ability_row is not None:
                self.error(f'{context}: unit_abilities has form {form_idx} but {FORM_FIELDS[form_idx]} is empty')
            if ability_row is not None:
                self.validate_ability_row(uid, form_idx, ability_row, is_summon_for_stats)

    def validate_summon_source(self, uid, u_name):
        for other_id, other_row in self.units_by_id.items():
            if other_id >= uid:
                continue
            for form_idx, field in enumerate(FORM_FIELDS):
                if other_row.get(field) == u_name:
                    ability_row = self.abilities_by_id.get(other_id, {}).get(form_idx)
                    if ability_row is None:
                        self.error(f'unit {uid}: Summon source {u_name!r} (unit {other_id}, form {form_idx}) has no abilities entry')
                    else:
                        abilities = [a for a in ability_row.get('Abilities', '').split('-') if a]
                        if 'Conjure' not in abilities:
                            self.error(f'unit {uid}: Summon source {u_name!r} (unit {other_id}, form {form_idx}) missing Conjure ability')
                    return
        self.error(f'unit {uid}: no unit found with form named {u_name!r} for Summon')

    def validate_talent_string(self, uid, talent_string, rarity, talent_map, cost_row, np_field_name, is_ultra):
        context = f'unit {uid}'
        label = 'UltraTalents' if is_ultra else 'Talents'
        talents_list = [t for t in talent_string.split('-') if t]
        if not talents_list:
            self.error(f'{context}: {label} string is empty despite being present')
            return

        if cost_row is None:
            self.error(f'{context}: no matching unit_costs entry for {label} validation')
            np_values = []
        else:
            np_values = [n for n in cost_row.get(np_field_name, '').split('-') if n]

        if len(np_values) != len(talents_list):
            self.error(f'{context}: {np_field_name} count ({len(np_values)}) does not match number of {label} ({len(talents_list)})')

        rarity_map = talent_map if is_ultra else talent_map.get(rarity)
        if not is_ultra and rarity_map is None:
            self.error(f'{context}: no talent map entry for rarity {rarity!r}')
            return

        for i, talent in enumerate(talents_list):
            match = TALENT_RE.fullmatch(talent)
            if not match:
                self.error(f'{context}: malformed {label} entry {talent!r}')
                continue
            ability_name, number_str = match.group(1), match.group(2)
            number = int(number_str)
            if number not in (1, 5, 10):
                self.error(f'{context}: {label} entry {talent!r} has invalid tier {number}')
            self.check_ability_name(ability_name, context, f'{label} ability')

            if i >= len(np_values):
                continue
            np_key = np_values[i]
            np_int = parse_int(np_key)
            if np_int is None or np_int <= 0:
                self.error(f'{context}: {np_field_name} value {np_key!r} is not a positive integer')
                continue

            entry = rarity_map.get(np_key) if rarity_map else None
            if entry is None:
                map_name = 'ut-np-map' if is_ultra else 'talent-np-map'
                rarity_note = '' if is_ultra else f' for rarity {rarity}'
                self.error(f'{context}: no entry for NP value {np_key!r} in {map_name}{rarity_note}')
                continue
            if not isinstance(entry, list) or len(entry) != number:
                actual_len = len(entry) if isinstance(entry, list) else 'N/A'
                self.error(f'{context}: NP map entry for {np_key!r} has length {actual_len}, expected {number}')

    def validate_ability_row(self, uid, form_idx, row, is_summon):
        context = f'unit {uid} form {form_idx}'
        cost = parse_int(row.get('Cost'))
        health = parse_int(row.get('Health'))
        damage = parse_int(row.get('Damage'))
        rng = parse_int(row.get('Range'))
        kb_count = parse_int(row.get('KBCount'))
        speed = parse_int(row.get('Speed'))

        allow_zero_stats = uid in SUMMON_EXCEPTION_IDS

        if is_summon:
            if cost != 0:
                self.error(f'{context}: Cost must be 0 for Summon unit, got {row.get("Cost")!r}')
            if health != 0:
                self.error(f'{context}: Health must be 0 for Summon unit, got {row.get("Health")!r}')
        else:
            min_cost = 0 if allow_zero_stats else 1
            if cost is None or cost < min_cost:
                self.error(f'{context}: Cost must be a positive integer, got {row.get("Cost")!r}')
            if health is None or health <= 0:
                self.error(f'{context}: Health must be a positive integer, got {row.get("Health")!r}')

        min_damage = 0 if allow_zero_stats else 1
        if damage is None or damage < min_damage:
            self.error(f'{context}: Damage must be a positive integer, got {row.get("Damage")!r}')
        min_range = 0 if allow_zero_stats else 1
        if rng is None or rng < min_range:
            self.error(f'{context}: Range must be a positive integer, got {row.get("Range")!r}')
        if kb_count is None or kb_count <= 0:
            self.error(f'{context}: KBCount must be a positive integer, got {row.get("KBCount")!r}')
        if speed is None or speed < 0:
            self.error(f'{context}: Speed must be a non-negative integer, got {row.get("Speed")!r}')

        cooldown = row.get('Cooldown', '')
        if not COOLDOWN_RE.fullmatch(cooldown):
            self.error(f'{context}: Cooldown {cooldown!r} must be a number with at most 2 decimal places')

        has_area = row.get('HasArea')
        if has_area not in ('T', 'F'):
            self.error(f'{context}: invalid HasArea {has_area!r}')

        traits = row.get('Traits', '')
        if traits not in ('All', 'Non-Metal', ''):
            trait_list = traits.split('-')
            for trait in trait_list:
                if trait not in self.traits:
                    self.error(f'{context}: unknown trait {trait!r}')
            if trait_list != sorted(trait_list):
                self.error(f'{context}: Traits {traits!r} not sorted alphabetically')

        abilities = [a for a in row.get('Abilities', '').split('-') if a]
        for ability in abilities:
            self.check_ability_name(ability, context, 'ability')

    def validate_cost(self, uid, row):
        context = f'unit {uid} (costs)'
        unit_row = self.units_by_id.get(uid)
        if unit_row is None:
            self.error(f'{context}: no matching entry in units file')
            return

        level_format = row.get('LevelFormat', '')
        if level_format and level_format not in self.leveling_types:
            self.error(f'{context}: invalid LevelFormat {level_format!r}')

        self.validate_xp_and_materials(uid, row, unit_row, 'True')
        self.validate_xp_and_materials(uid, row, unit_row, 'Ultra')

    def validate_talent_growth(self):
        try:
            data = load_js_module(TALENT_GROWTH_PATH)
        except (FileNotFoundError, json.JSONDecodeError) as e:
            self.error(f'talent-growth.js: could not be read/parsed ({e})')
            return

        if not isinstance(data, dict):
            self.error('talent-growth.js: TALENT_GROWTH_MAP must be an object')
            return

        for key, value in data.items():
            if key in ('talents', 'ultra_talents'):
                continue
            if not self.is_valid_ability(key):
                self.error(f'talent-growth.js: {key!r} is not a valid ability')
            if not is_number(value):
                self.error(f'talent-growth.js: {key!r} must be a number')

        for section in ('talents', 'ultra_talents'):
            section_data = data.get(section)
            if section_data is None:
                self.error(f'talent-growth.js: missing {section!r} key')
                continue
            if not isinstance(section_data, dict):
                self.error(f'talent-growth.js: {section!r} must be an object')
                continue

            field = 'Talents' if section == 'talents' else 'UltraTalents'
            for key, value in section_data.items():
                uid = parse_int(key)
                unit_row = None
                if uid is None or not (0 <= uid <= self.unit_count):
                    self.error(f'talent-growth.js: {section}: {key!r} is not a valid unit ID')
                else:
                    unit_row = self.units_by_id.get(uid)
                    if unit_row is None:
                        self.error(f'talent-growth.js: {section}: unit {uid} has no entry in the units file')

                if not isinstance(value, dict):
                    self.error(f'talent-growth.js: {section}.{key} must be an object')
                    continue

                actual_abilities = extract_talent_abilities(unit_row.get(field, '')) if unit_row is not None else None

                for opt_key, opt_value in value.items():
                    if not self.is_valid_ability(opt_key):
                        self.error(f'talent-growth.js: {section}.{key} has unknown ability {opt_key!r}')
                    elif actual_abilities is not None and opt_key not in actual_abilities:
                        self.error(f'talent-growth.js: {section}.{key}: unit {uid} does not have {opt_key!r} as a {field} ability')

                    if is_number(opt_value):
                        continue
                    if isinstance(opt_value, list) and len(opt_value) == 2 and all(is_number(v) for v in opt_value):
                        continue
                    self.error(f'talent-growth.js: {section}.{key}.{opt_key} must be a number or an array of two numbers')

    def validate_xp_and_materials(self, uid, row, unit_row, tier):
        context = f'unit {uid} (costs)'
        xp_field = f'{tier}XPCost'
        xp_value_raw = row.get(xp_field, '')
        form_field = 'TF' if tier == 'True' else 'UF'
        form_value = unit_row.get(form_field, '')

        materials = [(row.get(f'{tier}Material{i}', ''), row.get(f'{tier}MaterialCount{i}', '')) for i in range(1, 6)]

        seen_empty = False
        for i, (mat, count) in enumerate(materials, start=1):
            if bool(mat) != bool(count):
                self.error(f'{context}: {tier}Material{i}/{tier}MaterialCount{i} mismatch (one is empty, other is not)')
            if mat and seen_empty:
                self.error(f'{context}: {tier}Material{i} is set after an earlier empty slot')
            if not mat:
                seen_empty = True
            else:
                if not self.check_material_png(mat):
                    self.error(f'{context}: {tier}Material{i} {mat!r} has no matching png in assets/img/evo_mats')
                count_int = parse_int(count)
                if count_int is None or count_int <= 0:
                    self.error(f'{context}: {tier}MaterialCount{i} must be a positive integer, got {count!r}')

        has_materials = any(mat for mat, _ in materials)

        if xp_value_raw:
            if not form_value:
                self.error(f'{context}: {xp_field} present but {form_field} is empty')
            if not has_materials:
                self.error(f'{context}: {xp_field} present but no {tier}Material entries')
            xp_value = parse_int(xp_value_raw)
            if tier == 'True':
                if uid in TRUE_XP_COST_OVERRIDES:
                    expected = {TRUE_XP_COST_OVERRIDES[uid]}
                else:
                    rarity = unit_row.get('Rarity')
                    expected = TRUE_XP_COST_BY_RARITY.get(rarity)
                if expected is None:
                    rarity = unit_row.get('Rarity')
                    self.error(f'{context}: {xp_field} present but Rarity {rarity!r} has no valid TrueXPCost')
                elif xp_value not in expected:
                    self.error(f'{context}: {xp_field} {xp_value_raw!r} does not match expected {sorted(expected)}')
            else:
                if xp_value != ULTRA_XP_COST:
                    self.error(f'{context}: {xp_field} {xp_value_raw!r} does not match expected {ULTRA_XP_COST}')
        elif has_materials:
            self.error(f'{context}: {tier}Material entries present but {xp_field} is empty')


if __name__ == '__main__':
    validator = UnitValidator()
    errors = validator.run()

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if errors:
            for e in errors:
                f.write(e + '\n')
            f.write(f'{len(errors)} error(s) found.\n')
        else:
            f.write('All units valid.\n')

    if errors:
        for e in errors:
            print(e)
        print(f'{len(errors)} error(s) found.')
    else:
        print('All units valid.')
    print(f'Log written to {LOG_PATH}')