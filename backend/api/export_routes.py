import zipfile
from contextlib import nullcontext

from flask import Blueprint, jsonify, request, send_file

from services.db_converter import import_from_zips
from services.backup import BackupService
from services.restore import sync_floors, reseat_restored_records

# One way out, one way back (BACKUP_AND_RESTORE_RULES.md): the portable ZIP is
# the only backup this server makes or restores. Anything else is refused with
# one plain sentence and nothing changes.
DATABASE_FILE_MESSAGE = 'This is a database file, not a backup. Restore a backup made with Export backup.'
NOT_A_BACKUP_MESSAGE = 'This is not a backup made with Export backup.'
_SQLITE_MAGIC = b'SQLite format 3\x00'
_ZIP_MAGIC = b'PK\x03\x04'


def create_export_blueprint(ctx):
    blueprint = Blueprint('export_api', __name__)

    @blueprint.route('/api/db/export', methods=['GET'])
    def db_export():
        """The backup: a ZIP with the records as JSON (memosystem.json), every
        uploaded file under uploads/, and a manifest of checksums. The same
        format the app makes and restores offline."""
        if request.args.get('format', 'zip') != 'zip':
            return jsonify({'error': 'The backup is a ZIP (format=zip); no other export format is offered.'}), 400
        archive = BackupService().handle_portable_backup(ctx.db, ctx.upload_folder, getattr(ctx, 'lock', None))
        return send_file(
            archive,
            mimetype='application/zip',
            as_attachment=True,
            download_name='memosystem_backup.zip',
        )

    @blueprint.route('/api/db/import', methods=['POST'])
    def db_import():
        """Restore a backup made by /api/db/export or the app (one or more ZIP parts).
        Multipart form fields:
          file — the backup part(s), repeated for a multi-part set
          mode — 'merge' (default) | 'replace'
        """
        request.max_content_length = 128 * 1024 * 1024
        uploads = request.files.getlist('file')
        if not uploads:
            return jsonify({'error': 'No file provided'}), 400
        mode = request.form.get('mode', 'merge')
        if mode not in ('merge', 'replace'):
            mode = 'merge'

        archives = []
        for uploaded in uploads:
            name = (uploaded.filename or '').lower()
            content = uploaded.read()
            if content.startswith(_SQLITE_MAGIC) or name.endswith(('.db', '.sqlite', '.sqlite3')):
                return jsonify({'error': DATABASE_FILE_MESSAGE}), 400
            if not content.startswith(_ZIP_MAGIC):
                return jsonify({'error': NOT_A_BACKUP_MESSAGE}), 400
            archives.append(content)

        db = ctx.db
        lock = getattr(ctx, 'lock', None)
        try:
            with lock if lock is not None else nullcontext():
                floors = sync_floors(db)
                counts = import_from_zips(db, archives, ctx.upload_folder, mode,
                                          after_import=lambda: reseat_restored_records(db, floors))
            return jsonify({'success': True, 'format': 'zip', 'mode': mode, 'imported': counts})
        except (ValueError, UnicodeError, zipfile.BadZipFile) as error:
            return jsonify({'error': str(error)}), 400

    return blueprint
