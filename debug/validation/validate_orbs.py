import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
ORB_MAP_PATH = os.path.join(BASE_DIR, 'assets', 'orb-map.js')
ORB_TRAIT_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'orb', 'trait')
ORB_TYPE_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'orb', 'type')
ORB_RANK_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'orb', 'rank')
ORB_ABILITY_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'orb', 'ability')
LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validation_log.txt')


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


def check_numbered_images(dir_path, count, label, extra_names=None):
    errors = []
    names = list_png_names(dir_path)
    expected = {str(i) for i in range(count)}
    if extra_names:
        expected |= set(extra_names)

    for name in sorted(expected - names, key=lambda n: (len(n), n)):
        errors.append(f'{label}: missing image {name}.png in {dir_path}')
    for name in sorted(names - expected, key=lambda n: (len(n), n)):
        errors.append(f'{label}: unexpected image {name}.png in {dir_path}')

    return errors


def check_orbs():
    errors = []
    warnings = []

    settings = load_js_module(SETTINGS_PATH)
    orb_map = load_js_module(ORB_MAP_PATH)

    settings_traits = set(settings.get('traits', []))
    traits = orb_map.get('traits', [])
    types = orb_map.get('types', [])
    encoded_types = orb_map.get('encoded_types', [])
    type_mults = orb_map.get('type_mults', {})
    ranks = orb_map.get('ranks', [])
    abilities = orb_map.get('abilities', [])

    if not (set(traits) <= settings_traits):
        errors.append(f'ORB_MAP.traits contains entries not in SETTINGS.traits: {sorted(set(traits) - settings_traits)}')

    if len(traits) > 99:
        errors.append(f'ORB_MAP.traits has {len(traits)} entries, but only up to 99 are supported alongside the special 99.png/999.png images')
    else:
        errors.extend(check_numbered_images(ORB_TRAIT_DIR, len(traits), 'orb/trait', extra_names={'99', '999'}))

    if len(types) != len(encoded_types):
        errors.append(f'ORB_MAP.types has {len(types)} entries but encoded_types has {len(encoded_types)}')
    errors.extend(check_numbered_images(ORB_TYPE_DIR, len(types), 'orb/type'))

    ability_keys = {a.replace(' ', '_') for a in abilities}
    encoded_type_set = set(encoded_types)
    for section in ('atk', 'def'):
        section_data = type_mults.get(section, {})
        for key, value in section_data.items():
            if key not in encoded_type_set and key not in ability_keys:
                errors.append(f'ORB_MAP.type_mults.{section}.{key!r} is not an encoded type or an ability name')
            if not isinstance(value, list) or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in value):
                errors.append(f'ORB_MAP.type_mults.{section}.{key!r} must be an array of numbers')
            elif len(value) != len(ranks):
                errors.append(f'ORB_MAP.type_mults.{section}.{key!r} has {len(value)} entries, expected {len(ranks)} (matching ranks)')

    errors.extend(check_numbered_images(ORB_RANK_DIR, len(ranks), 'orb/rank'))

    errors.extend(check_numbered_images(ORB_ABILITY_DIR, len(abilities), 'orb/ability'))
    for ability in abilities:
        if '_' in ability:
            warnings.append(f'ORB_MAP.abilities: {ability!r} contains "_" - abilities should be written as they are displayed; spaces are automatically converted to "_" when used as type_mults keys')

    return errors, warnings


if __name__ == '__main__':
    errors, warnings = check_orbs()

    lines = list(errors) + [f'WARNING: {w}' for w in warnings]

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if lines:
            for line in lines:
                f.write(line + '\n')
        if not errors:
            f.write('All orb data valid.\n')
        if errors:
            f.write(f'{len(errors)} error(s) found.\n')

    if lines:
        for line in lines:
            print(line)
    if not errors:
        print('All orb data valid.')
    if errors:
        print(f'{len(errors)} error(s) found.')
    print(f'Log written to {LOG_PATH}')