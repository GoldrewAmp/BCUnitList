import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SORT_ORDER_PATH = os.path.join(BASE_DIR, 'assets', 'unit_data', 'sort_order.js')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validation_log.txt')


def load_js_object(path):
    with open(path, 'r', encoding='utf-8-sig') as f:
        content = f.read()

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


def load_settings():
    with open(SETTINGS_PATH, 'r', encoding='utf-8-sig') as f:
        content = f.read()

    content = re.sub(r'^\s*const\s+SETTINGS\s*=\s*', '', content, count=1)
    content = re.sub(r'export\s+default\s+SETTINGS\s*;?\s*$', '', content)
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


def check_sort_order():
    data = load_js_object(SORT_ORDER_PATH)
    max_num = load_settings()['unitCount']

    lines = []
    found = {}
    has_error = False

    for key, block in data.items():
        main = block['main']
        categories = block['categories']

        category_keys = set(categories.keys())
        main_set = set(main)

        missing_from_main = category_keys - main_set
        extra_in_main = main_set - category_keys
        main_duplicates = {name for name in main if main.count(name) > 1}

        lines.append(f'--- {key} ---')
        if missing_from_main:
            lines.append(f'  Category keys missing from main: {sorted(missing_from_main)}')
            has_error = True
        if extra_in_main:
            lines.append(f'  Extra values in main not in categories: {sorted(extra_in_main)}')
            has_error = True
        if main_duplicates:
            lines.append(f'  Duplicate entries in main: {sorted(main_duplicates)}')
            has_error = True
        if not (missing_from_main or extra_in_main or main_duplicates):
            lines.append('  main/categories OK')

        for values in categories.values():
            for entry in values:
                found.setdefault(entry, []).append(key)

    lines.append('--- Global number coverage ---')
    missing = [i for i in range(max_num + 1) if i not in found]
    duplicates = {num: keys for num, keys in found.items() if len(keys) > 1}

    if missing:
        lines.append(f'  Missing numbers (0 through {max_num}): {missing}')
        has_error = True
    else:
        lines.append(f'  All numbers 0 through {max_num} present.')

    if duplicates:
        lines.append(f'  Duplicate numbers: {duplicates}')
        has_error = True

    return lines, has_error


if __name__ == '__main__':
    lines, has_error = check_sort_order()

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        for line in lines:
            f.write(line + '\n')

    for line in lines:
        print(line)
    print(f'Log written to {LOG_PATH}')