import glob
import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
UNIT_DATA_DIR = os.path.join(BASE_DIR, 'assets', 'unit_data')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
ICON_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'unit_icon')
LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validation_log.txt')

FORM_FIELDS = ['NF', 'EF', 'TF', 'UF']
ICON_NAME_RE = re.compile(r'^(\d+)_([0-3])\.png$')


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


def load_units_by_id():
    import csv

    units_by_id = {}
    pattern = os.path.join(UNIT_DATA_DIR, 'units_*.csv')
    for path in glob.glob(pattern):
        with open(path, newline='', encoding='utf-8-sig') as f:
            for row in csv.DictReader(f):
                try:
                    uid = int(row.get('ID'))
                except (TypeError, ValueError):
                    continue
                units_by_id[uid] = row
    return units_by_id


def list_icons():
    icons = set()
    malformed = []
    if not os.path.isdir(ICON_DIR):
        return icons, malformed
    for fname in os.listdir(ICON_DIR):
        if not fname.lower().endswith('.png'):
            continue
        if fname == 'unknown.png':
            continue
        match = ICON_NAME_RE.fullmatch(fname)
        if match:
            icons.add((int(match.group(1)), int(match.group(2))))
        else:
            malformed.append(fname)
    return icons, malformed


def check_unit_icons():
    errors = []
    settings = load_js_module(SETTINGS_PATH)
    unit_count = settings['unitCount']
    skip_images = set(settings.get('skipImages', []))

    units_by_id = load_units_by_id()
    icons, malformed = list_icons()

    for fname in malformed:
        errors.append(f'unit_icon: {fname!r} does not match expected ID_FORM.png naming')

    for uid in range(unit_count + 1):
        if uid in skip_images:
            continue

        unit_row = units_by_id.get(uid)
        if unit_row is None:
            errors.append(f'unit {uid}: not found in units file, cannot validate icons')
            continue

        for form_idx, field in enumerate(FORM_FIELDS):
            expected = bool(unit_row.get(field, ''))
            has_icon = (uid, form_idx) in icons
            if expected and not has_icon:
                errors.append(f'unit {uid}: missing icon {uid}_{form_idx}.png for {field}')
            if not expected and has_icon:
                errors.append(f'unit {uid}: unexpected icon {uid}_{form_idx}.png ({field} is empty)')

    for uid, form_idx in icons:
        if uid in skip_images:
            continue
        if uid < 0 or uid > unit_count or uid not in units_by_id:
            errors.append(f'unit_icon: {uid}_{form_idx}.png does not correspond to a known unit')

    return errors


if __name__ == '__main__':
    errors = check_unit_icons()

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if errors:
            for e in errors:
                f.write(e + '\n')
            f.write(f'{len(errors)} error(s) found.\n')
        else:
            f.write('All unit icons valid.\n')

    if errors:
        for e in errors:
            print(e)
        print(f'{len(errors)} error(s) found.')
    else:
        print('All unit icons valid.')
    print(f'Log written to {LOG_PATH}')