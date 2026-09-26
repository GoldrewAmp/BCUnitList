import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
COST_MAP_PATH = os.path.join(BASE_DIR, 'assets', 'cost-map.js')
EVO_MATS_DIR = os.path.join(BASE_DIR, 'assets', 'img', 'evo_mats')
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


def check_evo_mats():
    errors = []

    try:
        cost_map = load_js_module(COST_MAP_PATH)
    except (FileNotFoundError, json.JSONDecodeError) as e:
        errors.append(f'cost-map.js: could not be read/parsed ({e})')
        return errors

    if not isinstance(cost_map, list):
        errors.append('cost-map.js: COST_MAP must be an array')
        return errors

    evo_mat_names = list_png_names(EVO_MATS_DIR)

    for i, inner in enumerate(cost_map):
        if not isinstance(inner, list):
            errors.append(f'COST_MAP[{i}] must be an array')
            continue
        for j, value in enumerate(inner):
            if not isinstance(value, str):
                errors.append(f'COST_MAP[{i}][{j}] must be a string, got {value!r}')
                continue
            if value and value not in evo_mat_names:
                errors.append(f'COST_MAP[{i}][{j}] ({value!r}) has no matching png in assets/img/evo_mats')

    return errors


if __name__ == '__main__':
    errors = check_evo_mats()

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if errors:
            for e in errors:
                f.write(e + '\n')
            f.write(f'{len(errors)} error(s) found.\n')
        else:
            f.write('All COST_MAP entries valid.\n')

    if errors:
        for e in errors:
            print(e)
        print(f'{len(errors)} error(s) found.')
    else:
        print('All COST_MAP entries valid.')
    print(f'Log written to {LOG_PATH}')