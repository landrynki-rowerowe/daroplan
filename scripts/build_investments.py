#!/usr/bin/env python3
"""Build public investment history from the approved-only content checkout."""
import argparse
import calendar
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
from jsonschema import Draft202012Validator, FormatChecker

SCHEMA = Path(__file__).with_name('SCHEMA_AKTUALNOSCI.json')
ID = re.compile(r'^IR-\d{3}$')


def load(path):
    def unique(pairs):
        out = {}
        for k, v in pairs:
            if k in out:
                raise ValueError(f'duplicate JSON key: {k}')
            out[k] = v
        return out
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique,
                      parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))


def bounds(value):
    parts = [int(x) for x in value.split('-')]
    y = parts[0]
    m = parts[1] if len(parts) > 1 else 1
    d = parts[2] if len(parts) > 2 else 1
    start = date(y, m, d)
    end = (date(y, 12, 31) if len(parts) == 1 else
           date(y, m, calendar.monthrange(y, m)[1]) if len(parts) == 2 else start)
    return start, end


def validate(item, relative, validator):
    validator.validate(item)
    inv, uid, rev = item['investment_id'], item['update_id'], item['revision']
    expected = Path(inv) / f'{uid}_r{rev:04d}.json'
    if relative != expected or not uid.startswith(inv + '-U'):
        raise ValueError('ID, revision or path mismatch')
    if item['editorial_status'] != 'approved':
        raise ValueError('unapproved content in public input')
    prev = item['supersedes_revision']
    if (rev == 1 and prev is not None) or (rev > 1 and prev != rev - 1):
        raise ValueError('invalid revision reference')
    if item['revised_at'] < item['created_at']:
        raise ValueError('revised_at precedes created_at')
    event = item['event_date']
    if event:
        start = bounds(event['start'])[0]
        if event['end'] and bounds(event['end'])[1] < start:
            raise ValueError('event end before start')
    seen = set()
    for s in item['sources']:
        u = urlsplit(s['url'])
        host = (u.hostname or '').lower().rstrip('.')
        if u.scheme not in ('http', 'https') or not host or u.username or u.password:
            raise ValueError('invalid source URL')
        if host == 'ztp.krakow.pl' or host.endswith('.ztp.krakow.pl'):
            raise ValueError('excluded source')
        if s['id'] in seen:
            raise ValueError('duplicate source ID')
        seen.add(s['id'])
        if s['publication_date']:
            bounds(s['publication_date'])
    if not set(re.findall(r'\bS[1-9]\d*\b', ' '.join(re.findall(r'\[[^\]]+\]', item['body'])))) <= seen:
        raise ValueError('unresolved source reference')
    for key in ('title', 'body'):
        if not item[key].strip() or re.search(r'\[(?:DO UZUPEŁNIENIA|OPCJONALNIE DO UZUPEŁNIENIA)', item[key], re.I):
            raise ValueError('empty text or placeholder')


def build(input_dir):
    validator = Draft202012Validator(load(SCHEMA), format_checker=FormatChecker())
    if not input_dir.is_dir():
        raise ValueError('missing approved input directory')
    latest = {}
    for path in sorted(input_dir.rglob('*.json')):
        relative = path.relative_to(input_dir)
        try:
            item = load(path)
            validate(item, relative, validator)
            key = item['update_id']
            if key not in latest or item['revision'] > latest[key]['revision']:
                latest[key] = item
        except Exception as exc:
            raise ValueError(f'{relative}: {exc}') from exc
    if not latest:
        raise ValueError('empty public input; refusing to replace existing output')
    histories = {}
    for item in latest.values():
        histories.setdefault(item['investment_id'], []).append(item)
    def sort_key(item):
        ev = item['event_date']
        ordinal = bounds(ev['end'] or ev['start'])[1].toordinal() if ev else 0
        return (-ordinal, item['update_id'])
    for items in histories.values():
        items.sort(key=sort_key)
    return histories


def write_outputs(histories, output_dir, names=None):
    # Validate the full input before writing. Outputs are derived, never source edits.
    output_dir.mkdir(parents=True, exist_ok=True)
    names = names or {}
    index = []
    for inv, items in sorted(histories.items()):
        index.append({'investment_id': inv, 'update_count': len(items),
                      'history_file': f'{inv}.json', 'name': names.get(inv, inv)})
        (output_dir / f'{inv}.json').write_text(json.dumps({
            'schema_version': '1.0', 'investment_id': inv, 'name': names.get(inv, inv), 'updates': items
        }, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    # Index written last; old unreferenced files are not advertised.
    (output_dir / 'index.json').write_text(json.dumps({
        'schema_version': '1.0', 'investments': index
    }, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--registry', type=Path)
    args = parser.parse_args()
    names = load(args.registry) if args.registry else {}
    if not isinstance(names, dict) or any(not ID.fullmatch(k) or not isinstance(v, str) or not v.strip() for k, v in names.items()):
        raise ValueError('invalid name registry')
    write_outputs(build(args.input), args.output, names)
