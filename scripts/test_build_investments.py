import copy
import json
import tempfile
import unittest
from pathlib import Path

from build_investments import build, write_outputs

ROOT = Path(__file__).resolve().parents[1]
# Already approved public pilot entry; tests use only temporary copies.
PILOT = json.loads((ROOT / 'data/investments/generated/IR-002.json').read_text(encoding='utf-8'))['updates'][0]


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.src = self.root / 'updates'
        self.src.mkdir()
        self.item = copy.deepcopy(PILOT)

    def put(self, item, name=None):
        folder = self.src / item['investment_id']
        folder.mkdir(exist_ok=True)
        path = folder / (name or f"{item['update_id']}_r{item['revision']:04d}.json")
        path.write_text(json.dumps(item, ensure_ascii=False), encoding='utf-8')
        return path

    def test_pilot_roundtrip(self):
        self.put(self.item)
        histories = build(self.src)
        self.assertEqual(histories, {'IR-002': [self.item]})
        out = self.root / 'generated'
        write_outputs(histories, out, {'IR-002': 'Nawojki'})
        self.assertEqual(json.loads((out / 'IR-002.json').read_text())['updates'], [self.item])
        self.assertEqual(json.loads((out / 'index.json').read_text())['investments'][0]['update_count'], 1)

    def test_latest_revision(self):
        self.put(self.item)
        new = copy.deepcopy(self.item)
        new.update(revision=2, supersedes_revision=1)
        self.put(new)
        self.assertEqual(build(self.src)['IR-002'], [new])

    def test_chronology_and_unknown(self):
        self.put(self.item)
        month = copy.deepcopy(self.item)
        month.update(update_id='IR-002-U9998', event_date={'start': '2026-03', 'end': None})
        self.put(month)
        unknown = copy.deepcopy(self.item)
        unknown.update(update_id='IR-002-U9999', event_date=None)
        self.put(unknown)
        self.assertEqual(build(self.src)['IR-002'], [month, self.item, unknown])

    def test_draft_rejected(self):
        self.item['editorial_status'] = 'draft'
        self.put(self.item)
        with self.assertRaises(ValueError):
            build(self.src)

    def test_excluded_source(self):
        self.item['sources'][0]['url'] = 'https://test.ztp.krakow.pl/x'
        self.put(self.item)
        with self.assertRaises(ValueError):
            build(self.src)

    def test_wrong_path(self):
        self.put(self.item, 'IR-002-U0006_r9999.json')
        with self.assertRaises(ValueError):
            build(self.src)

    def test_invalid_calendar_date(self):
        self.item['event_date'] = {'start': '2026-02-31', 'end': None}
        self.put(self.item)
        with self.assertRaises(ValueError):
            build(self.src)

    def test_unresolved_source_reference(self):
        self.item['body'] += ' [S9999]'
        self.put(self.item)
        with self.assertRaises(ValueError):
            build(self.src)

    def test_empty_input(self):
        with self.assertRaises(ValueError):
            build(self.src)


if __name__ == '__main__':
    unittest.main()
