import json
import os
import re

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CATEGORY_DIR = os.path.join(BASE_DIR, 'assets', 'unit_data', 'category')
SETTINGS_PATH = os.path.join(BASE_DIR, 'assets', 'settings.js')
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


def is_valid_id_entry(entry):
    return isinstance(entry, (int, float)) and not isinstance(entry, bool)


class CategoryValidator:
    def __init__(self):
        self.errors = []
        self.warnings = []
        settings = load_js_module(SETTINGS_PATH)
        self.unit_count = settings['unitCount']
        self.category_types = settings.get('categoryTypes', [])
        self.supercats = {}
        self.cache = {}

    def error(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)

    def load_supercategories(self):
        expected_files = {f'{name}.json' for name in self.category_types}
        actual_files = set()
        if os.path.isdir(CATEGORY_DIR):
            actual_files = {f for f in os.listdir(CATEGORY_DIR) if f.lower().endswith('.json')}

        for fname in sorted(expected_files - actual_files):
            self.error(f'SETTINGS.categoryTypes: missing file assets/unit_data/category/{fname}')
        for fname in sorted(actual_files - expected_files):
            self.error(f'SETTINGS.categoryTypes: unexpected file assets/unit_data/category/{fname}')

        for name in self.category_types:
            path = os.path.join(CATEGORY_DIR, f'{name}.json')
            if not os.path.isfile(path):
                continue
            try:
                with open(path, 'r', encoding='utf-8-sig') as f:
                    data = json.load(f)
            except json.JSONDecodeError as e:
                self.error(f'{name}.json is not valid JSON ({e})')
                continue
            if not isinstance(data, dict):
                self.error(f'{name}.json must be an object mapping category names to arrays')
                continue
            self.supercats[name] = data

    def resolve(self, node, visiting):
        if node in self.cache:
            return self.cache[node]

        supercat_name, cat_name = node
        node_label = f'{supercat_name}.json:{cat_name}'

        if node in visiting:
            self.error(f'Category {node_label} is self-referential (directly or indirectly contains itself)')
            return set()

        visiting.add(node)
        entries = self.supercats.get(supercat_name, {}).get(cat_name, [])
        if not isinstance(entries, list):
            self.error(f'Category {node_label} must be an array')
            visiting.discard(node)
            self.cache[node] = set()
            return set()

        collected = []
        for entry in entries:
            if is_valid_id_entry(entry):
                uid = int(entry)
                if not (0 <= uid <= self.unit_count):
                    self.error(f'Category {node_label}: {entry!r} is not a valid unit ID')
                    continue
                collected.append(uid)
            elif isinstance(entry, list) and len(entry) == 2 and all(isinstance(v, str) for v in entry):
                ref_super, ref_cat = entry
                if ref_super not in self.supercats:
                    self.error(f'Category {node_label}: references unknown supercategory file {ref_super!r}')
                    continue
                if ref_cat not in self.supercats[ref_super]:
                    self.error(f'Category {node_label}: references unknown category {ref_cat!r} in {ref_super!r}')
                    continue
                collected.extend(self.resolve((ref_super, ref_cat), visiting))
            else:
                self.error(f'Category {node_label}: invalid entry {entry!r} (must be a unit ID or a [supercategory, category] pair)')

        visiting.discard(node)

        duplicates = sorted({uid for uid in collected if collected.count(uid) > 1})
        if duplicates:
            self.error(f'Category {node_label}: duplicate units {duplicates}')

        result = set(collected)
        self.cache[node] = result
        return result

    def run(self):
        self.load_supercategories()

        all_seen_units = set()
        for supercat_name, categories in self.supercats.items():
            for cat_name in categories:
                result = self.resolve((supercat_name, cat_name), set())
                all_seen_units |= result

        missing_units = [uid for uid in range(self.unit_count + 1) if uid not in all_seen_units]
        if missing_units:
            self.warn(f'The following valid units do not appear in any category: {missing_units}')

        return self.errors, self.warnings


if __name__ == '__main__':
    validator = CategoryValidator()
    errors, warnings = validator.run()

    lines = list(errors) + [f'WARNING: {w}' for w in warnings]

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        if lines:
            for line in lines:
                f.write(line + '\n')
        if not errors:
            f.write('All categories valid.\n')
        if errors:
            f.write(f'{len(errors)} error(s) found.\n')

    if lines:
        for line in lines:
            print(line)
    if not errors:
        print('All categories valid.')
    if errors:
        print(f'{len(errors)} error(s) found.')
    print(f'Log written to {LOG_PATH}')