import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

LOG_PATH = os.path.join(SCRIPT_DIR, 'validation_log.txt')

import validate_categories
import validate_sort_order
import validate_units
import validate_unit_icons
import validate_orbs
import validate_settings
import validate_evo_mats


def run_categories():
    return validate_categories.CategoryValidator().run()


def run_sort_order():
    lines, has_error = validate_sort_order.check_sort_order()
    return (lines if has_error else []), []


def run_units():
    return validate_units.UnitValidator().run(), []


def run_unit_icons():
    return validate_unit_icons.check_unit_icons(), []


def run_orbs():
    return validate_orbs.check_orbs()


def run_settings():
    return validate_settings.SettingsValidator().run(), []


def run_evo_mats():
    return validate_evo_mats.check_evo_mats(), []


SCRIPTS = [
    ('validate_categories.py', run_categories),
    ('validate_sort_order.py', run_sort_order),
    ('validate_units.py', run_units),
    ('validate_unit_icons.py', run_unit_icons),
    ('validate_orbs.py', run_orbs),
    ('validate_settings.py', run_settings),
    ('validate_evo_mats.py', run_evo_mats),
]


def main():
    sections = []

    for name, runner in SCRIPTS:
        try:
            errors, warnings = runner()
        except Exception as e:
            sections.append(f'=== {name} ===\n  Failed to run: {e}')
            continue

        if not errors and not warnings:
            continue

        lines = [f'=== {name} ===']
        lines.extend(f'  {e}' for e in errors)
        lines.extend(f'  WARNING: {w}' for w in warnings)
        sections.append('\n'.join(lines))

    report = '\n\n'.join(sections) if sections else 'All validation scripts passed with no errors or warnings.\n'

    with open(LOG_PATH, 'w', encoding='utf-8') as f:
        f.write(report)
        if not report.endswith('\n'):
            f.write('\n')

    print(report)
    print(f'Log written to {LOG_PATH}')


if __name__ == '__main__':
    main()