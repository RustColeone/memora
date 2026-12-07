"""Restore failures must leave synthetic records and files intact."""
import hashlib
import io
import json
import os
import sys
import tempfile
import threading
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch
import zipfile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
from flask import Flask
from api.export_routes import create_export_blueprint
from services.db import Database
from services.db_converter import export_to_bundle, export_to_zip, import_from_bundle, import_from_zips
from services.operations import OperationsService
from services.operations_store import OperationsStore


def bundle(prefix):
    return {'version': 1,
            'memos': [{'id': prefix+'-memo', 'description': prefix, 'ts': 1000, 'images': ['/uploads/photo.bin']}],
            'finance': [{'id': prefix+'-finance', 'description': prefix, 'price': 12.5, 'ts': 1000}],
            'planner': [{'id': prefix+'-planner', 'kind': 'todo', 'title': prefix, 'ts': 1000}]}


def archive(data, files=None):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as z:
        z.writestr('memosystem.json', json.dumps(data))
        for name, content in (files or {}).items():
            z.writestr(name, content)
    return stream.getvalue()


class BackupRestoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='memora_restore_')
        self.addCleanup(self.temp.cleanup)
        self.db = Database(os.path.join(self.temp.name, 'live.db'))
        self.addCleanup(self.db.close)
        self.uploads = os.path.join(self.temp.name, 'uploads')
        os.makedirs(self.uploads)
        with open(os.path.join(self.uploads, 'photo.bin'), 'wb') as writer:
            writer.write(b'original-photo')
        import_from_bundle(self.db, bundle('original'), 'replace')
        self.original = export_to_bundle(self.db)
        app = Flask(__name__)
        app.register_blueprint(create_export_blueprint(SimpleNamespace(db=self.db, upload_folder=self.uploads, lock=threading.RLock())))
        self.client = app.test_client()

    def post(self, content, fmt='zip', mode='replace'):
        return self.client.post('/api/db/import', data={'file': (io.BytesIO(content), 'backup.'+fmt), 'format': fmt, 'mode': mode})

    def assert_original(self):
        current = export_to_bundle(self.db)
        self.assertEqual({k: v for k, v in current.items() if k != 'exported_at'},
                         {k: v for k, v in self.original.items() if k != 'exported_at'})
        with open(os.path.join(self.uploads, 'photo.bin'), 'rb') as reader:
            self.assertEqual(reader.read(), b'original-photo')

    def test_portable_backup_covers_three_sections_and_verified_files(self):
        response = self.client.get('/api/db/export?format=zip')
        self.assertEqual(response.status_code, 200)
        with zipfile.ZipFile(io.BytesIO(response.data)) as z:
            self.assertIsNone(z.testzip())
            exported = json.loads(z.read('memosystem.json'))
            for key in ('memos', 'finance', 'planner'):
                self.assertEqual(len(exported[key]), 1)
            for item in json.loads(z.read('manifest.json'))['files']:
                data = z.read(item['path'])
                self.assertEqual(len(data), item['size'])
                self.assertEqual(hashlib.sha256(data).hexdigest(), item['sha256'])
        response.close()

    def test_invalid_late_section_does_not_commit_earlier_section(self):
        incoming = bundle('incoming')
        with patch('services.db_converter._import_planner', side_effect=ValueError('late section failure')):
            response = self.post(archive(incoming))
        self.assertEqual(response.status_code, 400)
        self.assert_original()

    def test_traversal_in_later_archive_changes_nothing(self):
        first = archive(bundle('incoming'), {'uploads/photo.bin': b'new-photo'})
        second = archive(bundle('second'), {'uploads/../escape.bin': b'bad'})
        with self.assertRaisesRegex(ValueError, 'Unsafe archive path'):
            import_from_zips(self.db, [first, second], self.uploads, 'replace')
        self.assert_original()
        self.assertFalse(os.path.exists(os.path.join(self.temp.name, 'escape.bin')))

    def test_late_database_failure_rolls_back_promoted_files(self):
        incoming = archive(bundle('incoming'), {'uploads/photo.bin': b'new-photo', 'uploads/new.bin': b'new'})
        def fail():
            raise RuntimeError('snapshot cannot be saved')
        with self.assertRaisesRegex(RuntimeError, 'snapshot'):
            import_from_zips(self.db, [incoming], self.uploads, 'replace', after_import=fail)
        self.assert_original()
        self.assertFalse(os.path.exists(os.path.join(self.uploads, 'new.bin')))

    def test_file_promotion_failure_rolls_back_records_and_previous_file(self):
        incoming = archive(bundle('incoming'), {'uploads/photo.bin': b'new-photo', 'uploads/new.bin': b'new'})
        replace = os.replace
        def fail_second(source, destination):
            if destination.endswith('new.bin'):
                raise OSError('disk is full')
            return replace(source, destination)
        with patch('services.db_converter.os.replace', side_effect=fail_second):
            with self.assertRaisesRegex(OSError, 'disk is full'):
                import_from_zips(self.db, [incoming], self.uploads, 'replace')
        self.assert_original()

    def test_checksum_mismatch_never_promotes_records_or_files(self):
        source = export_to_zip(self.db, self.uploads)
        target = io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(source)) as original, zipfile.ZipFile(target, 'w') as corrupt:
            for name in original.namelist():
                corrupt.writestr(name, b'changed-photo' if name == 'uploads/photo.bin' else original.read(name))
        response = self.post(target.getvalue(), 'zip')
        self.assertEqual(response.status_code, 400)
        self.assert_original()

    def test_restored_sections_reach_existing_sync_clients_and_keep_receipts(self):
        store = OperationsStore(self.db)
        service = OperationsService(store)
        for variant in ('default', 'finance', 'planner'):
            service.reseat_snapshot_from_entries([], variant, 50)
            store.append_operation({'type': 'create', 'entryId': 'old', 'data': {'id': 'old'}, 'clientOpId': variant+'-receipt'}, variant)
        floors = {v: store.max_op_id(v) for v in ('default', 'finance', 'planner')}
        response = self.post(archive(bundle('restored')))
        self.assertEqual(response.status_code, 200, response.data)
        for variant in floors:
            result, status = service.handle_pull_operations(floors[variant], variant)
            self.assertEqual(status, 200)
            self.assertTrue(result['needsFullSync'])
            self.assertEqual(len(result['snapshot']['entries']), 1)
            self.assertGreater(result['snapshot']['snapshotId'], floors[variant])
            self.assertIsNotNone(self.db.fetchone('SELECT * FROM operation_receipts WHERE variant=? AND client_op_id=?', [variant, variant+'-receipt']))
            self.assertLess(abs(result['serverTime'] - time.time()*1000), 2000)

    def test_database_files_and_look_alike_formats_are_refused(self):
        source_path = os.path.join(self.temp.name, 'source.db')
        source = Database(source_path)
        import_from_bundle(source, bundle('raw-restored'), 'replace')
        source.close()
        with open(source_path, 'rb') as reader:
            raw = reader.read()
        message = 'This is a database file, not a backup. Restore a backup made with Export backup.'
        for content, fmt in ((raw, 'db'), (raw, 'zip'), (b'SQLite format 3\x00' + b'\x00' * 4096, 'db'), (b'not sqlite', 'db')):
            response = self.post(content, fmt)
            self.assertEqual(response.status_code, 400)
            self.assertEqual(response.get_json()['error'], message)
            self.assert_original()
        for content, fmt in ((json.dumps(bundle('json-dump')).encode(), 'json'), (b'random bytes', 'bin')):
            response = self.post(content, fmt)
            self.assertEqual(response.status_code, 400)
            self.assertIn('not a backup', response.get_json()['error'])
            self.assert_original()
        for fmt in ('json', 'db', 'unknown'):
            response = self.client.get('/api/db/export?format=' + fmt)
            self.assertEqual(response.status_code, 400)
            self.assertNotEqual(response.mimetype, 'application/octet-stream')


def complete_bundle(prefix):
    """Everything the app's exportBundle() writes, in its format."""
    return {
        'version': 1,
        'memos': [{'id': prefix+'-note', 'description': 'note', 'ts': 1000, 'updatedAt': '2026-01-01T00:00:00.000Z',
                   'images': ['/uploads/2026-01-01/a.jpg'], 'imageMeta': {'uploads/2026-01-01/a.jpg': {'w': 4}}, 'safe': True},
                  {'id': prefix+'-open', 'description': 'not safe', 'ts': 1000}],
        'finance': [{'id': prefix+'-buy', 'description': 'lunch', 'ts': 1000, 'sheet': 'Company', 'total': 9.5, 'tax': '8.25%',
                     'store': 'Cafe', 'paidWith': 'Card', 'notes': 'team', 'imageMeta': {'k': {'x': 1}}}],
        'planner': [{'id': prefix+'-todo', 'kind': 'todo', 'title': 'call', 'ts': 1000}],
        'docs': {'vault': [{'id': prefix+'-v1', 'kind': 'item', 'cipher': 'opaque==', 'ts': 1000}],
                 'contacts': [{'id': prefix+'-c1', 'kind': 'contact', 'name': 'Ada', 'ts': 1000}],
                 'messages': [{'id': prefix+'-m1', 'chatId': prefix+'-c1', 'role': 'user', 'text': 'hi', 'ts': 1000}]},
        'chat': {'default': [{'id': prefix+'-chat1', 'role': 'user', 'content': 'old chat', 'ts': '2026-01-01T00:00:00.000Z'}]},
        'savedSearches': [{'id': prefix+'-s1', 'name': 'Receipts', 'query': 'tag:receipt'}],
    }


class CompleteBackupTests(unittest.TestCase):
    """A server backup carries everything the app's backup does, in the same
    format, so either restores into the other."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='memora_complete_')
        self.addCleanup(self.temp.cleanup)
        self.db = Database(os.path.join(self.temp.name, 'live.db'))
        self.addCleanup(self.db.close)
        self.uploads = os.path.join(self.temp.name, 'uploads')
        os.makedirs(os.path.join(self.uploads, '2026-01-01'))
        os.makedirs(os.path.join(self.uploads, '.thumbs', '240', '2026-01-01'))
        with open(os.path.join(self.uploads, '2026-01-01', 'a.jpg'), 'wb') as writer:
            writer.write(b'photo')
        with open(os.path.join(self.uploads, '.thumbs', '240', '2026-01-01', 'a.jpg.jpg'), 'wb') as writer:
            writer.write(b'thumb')

    def fresh(self, name):
        db = Database(os.path.join(self.temp.name, name))
        self.addCleanup(db.close)
        return db

    def test_app_backup_restores_completely_and_exports_back_in_the_app_format(self):
        app_bundle = complete_bundle('app')
        self.db.execute("INSERT INTO settings (key,value) VALUES ('llm_config', ?)", [json.dumps({'openai_api_key': 'sk-secret'})])
        import_from_zips(self.db, [archive(app_bundle)], self.uploads, 'replace')
        archive_bytes = export_to_zip(self.db, self.uploads)
        with zipfile.ZipFile(io.BytesIO(archive_bytes)) as z:
            out = json.loads(z.read('memosystem.json'))
            names = z.namelist()
        self.assertNotIn('llm_config', out, 'AI keys are setup, not backup content')
        self.assertNotIn('sk-secret', json.dumps(out))
        self.assertFalse(any('.thumbs' in n for n in names), 'cached thumbnails are not backed up')
        self.assertIn('uploads/2026-01-01/a.jpg', names)
        memos = {m['id']: m for m in out['memos']}
        self.assertTrue(memos['app-note']['safe'])
        self.assertNotIn('safe', memos['app-open'])
        self.assertEqual(memos['app-note']['imageMeta'], {'uploads/2026-01-01/a.jpg': {'w': 4}})
        buy = out['finance'][0]
        self.assertEqual((buy['sheet'], buy['tax'], buy['store'], buy['paidWith'], buy['notes'], buy['imageMeta']),
                         ('Company', '8.25%', 'Cafe', 'Card', 'team', {'k': {'x': 1}}))
        self.assertEqual(out['docs']['vault'][0]['cipher'], 'opaque==')
        self.assertEqual(out['docs']['contacts'][0]['name'], 'Ada')
        self.assertEqual(out['docs']['messages'][0]['text'], 'hi')
        self.assertEqual(out['chat'], app_bundle['chat'])
        self.assertEqual(out['savedSearches'], app_bundle['savedSearches'])

        # ... and that export restores into another server with nothing lost.
        other = self.fresh('other.db')
        other_uploads = os.path.join(self.temp.name, 'other-uploads')
        import_from_zips(other, [archive_bytes], other_uploads, 'replace')
        again = export_to_bundle(other)
        for key in ('memos', 'finance', 'planner', 'docs', 'chat', 'savedSearches'):
            self.assertEqual(again[key], out[key], key)
        self.assertTrue(os.path.exists(os.path.join(other_uploads, '2026-01-01', 'a.jpg')))
        self.assertFalse(os.path.exists(os.path.join(other_uploads, '.thumbs')))

    def test_merge_keeps_what_is_newer_and_old_backups_leave_missing_sections(self):
        import_from_bundle(self.db, complete_bundle('x'), 'replace')
        # A backup made before docs, chat and saved searches existed leaves them as they are.
        import_from_bundle(self.db, {'version': 1, 'memos': []}, 'replace')
        out = export_to_bundle(self.db)
        self.assertEqual(len(out['docs']['vault']), 1)
        self.assertEqual(len(out['chat']['default']), 1)
        self.assertEqual(len(out['savedSearches']), 1)
        # An explicit empty section in a current backup means empty.
        import_from_bundle(self.db, {'version': 1, 'docs': {'vault': []}, 'chat': {}, 'savedSearches': []}, 'replace')
        out = export_to_bundle(self.db)
        self.assertEqual((out['docs']['vault'], out['chat'], out['savedSearches']), ([], {}, []))
        self.assertEqual(len(out['docs']['contacts']), 1, 'a collection the backup does not mention is left alone')
        # Merge adds chat messages and saved searches by id.
        import_from_bundle(self.db, {'version': 1, 'chat': {'default': [{'id': 'm2', 'role': 'user', 'content': 'b', 'ts': '2026-02-01T00:00:00Z'},
                                                                        {'id': 'm1', 'role': 'user', 'content': 'a', 'ts': '2026-01-01T00:00:00Z'}]},
                                     'savedSearches': [{'id': 's9', 'name': 'Nine'}]}, 'merge')
        import_from_bundle(self.db, {'version': 1, 'chat': {'default': [{'id': 'm3', 'role': 'assistant', 'content': 'c', 'ts': '2026-03-01T00:00:00Z'}]},
                                     'savedSearches': [{'id': 's8', 'name': 'Eight'}]}, 'merge')
        out = export_to_bundle(self.db)
        self.assertEqual([m['id'] for m in out['chat']['default']], ['m1', 'm2', 'm3'])
        self.assertEqual({s['id'] for s in out['savedSearches']}, {'s8', 's9'})

    def test_older_server_backups_still_restore_their_chat(self):
        legacy = {'version': 1, 'memos': [],
                  'chat': {'prompt': '', 'meta': {}, 'summaries': {}, 'messages': [{'id': 'old1', 'role': 'user', 'content': 'hello', 'created_at': '2025-01-01T00:00:00Z'}]},
                  'chat_finance': {'prompt': '', 'meta': {}, 'summaries': {}, 'messages': [{'id': 'old2', 'role': 'assistant', 'content': 'spent', 'created_at': '2025-01-02T00:00:00Z'}]},
                  'llm_config': {'openai_api_key': 'sk-from-backup'}}
        import_from_bundle(self.db, legacy, 'replace')
        out = export_to_bundle(self.db)
        self.assertEqual([m['content'] for m in out['chat']['default']], ['hello'])
        self.assertEqual([m['content'] for m in out['chat']['finance']], ['spent'])
        self.assertIsNone(self.db.fetchone("SELECT 1 FROM settings WHERE key='llm_config'"), 'keys in an old backup are not restored')


if __name__ == '__main__':
    unittest.main(verbosity=2)
