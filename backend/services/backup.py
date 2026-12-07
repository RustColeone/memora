import tempfile
from contextlib import ExitStack


class BackupService:
    """The server's one backup: the portable ZIP (records + uploads + checksums),
    the same format the app makes. Never the data folder itself: that holds the
    sync password, upload-token key and AI keys, which a backup leaves out."""

    def handle_portable_backup(self, db, upload_folder, lock=None):
        from services.db_converter import export_to_zip
        archive = tempfile.TemporaryFile()
        try:
            with ExitStack() as locks:
                if lock is not None:
                    locks.enter_context(lock)
                locks.enter_context(db._lock)
                if db.fetchone('PRAGMA quick_check')[0] != 'ok':
                    raise RuntimeError('Backup database verification failed')
                export_to_zip(db, upload_folder, output=archive)
            return archive
        except Exception:
            archive.close()
            raise
