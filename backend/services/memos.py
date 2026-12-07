import uuid
from datetime import datetime, timedelta


def _now_iso():
    return datetime.utcnow().isoformat() + 'Z'


def upload_urls(entry):
    """Every /uploads/... file an entry points at: its images and attachments."""
    urls = []
    for url in (entry or {}).get('images') or []:
        if isinstance(url, str) and url.startswith('/uploads/'):
            urls.append(url)
    for attachment in (entry or {}).get('attachments') or []:
        if not isinstance(attachment, dict):
            continue
        url, stored = attachment.get('url'), attachment.get('storedPath')
        if isinstance(url, str) and url.startswith('/uploads/'):
            urls.append(url)
        elif isinstance(stored, str) and stored.startswith('uploads/'):
            urls.append('/' + stored)
    return list(dict.fromkeys(urls))


class MemosService:
    """Server-side CRUD for single entries.

    Each call reads and writes only the entry it touches through the entry
    store (one SQLite row per entry), instead of loading and re-saving every
    entry; that full rewrite took seconds per save at tens of thousands of
    entries. `url_in_use(url, exclude_id)` answers "does any other entry still
    show this file?" in SQL; `release(url, still_used)` lets go of one
    reference and removes the file with the last one.
    """

    def handle_get_all_memos(self, variant, get_memos_for_variant):
        return get_memos_for_variant(variant), 200

    def handle_create_memo(self, payload, variant, store):
        new_memo = dict(payload or {})
        new_memo['id'] = new_memo.get('id') or str(uuid.uuid4())
        new_memo['createdAt'] = new_memo.get('createdAt') or _now_iso()
        new_memo.setdefault('updatedAt', new_memo['createdAt'])
        store.upsert(new_memo, variant)
        return new_memo, 201

    @staticmethod
    def _release(urls, memo_id, url_in_use, release):
        for url in urls:
            release(url, still_used=url_in_use(url, memo_id))

    def handle_update_memo(self, memo_id, updated_data, variant, store, url_in_use, release):
        memo = store.get_one(memo_id, variant)
        if memo is None:
            return {'message': 'Memo not found'}, 404
        before = upload_urls(memo)
        memo.update(updated_data)
        memo['id'] = memo_id
        memo['updatedAt'] = _now_iso()
        store.upsert(memo, variant)
        kept = set(upload_urls(memo))
        self._release([url for url in before if url not in kept], memo_id, url_in_use, release)
        return memo, 200

    def handle_delete_memo(self, memo_id, permanent, variant, store, url_in_use, release):
        memo = store.get_one(memo_id, variant)
        if memo is None:
            return {'message': 'Memo not found'}, 404
        if permanent:
            store.hard_delete(memo_id, variant)
            self._release(upload_urls(memo), memo_id, url_in_use, release)
            return {'message': 'Memo permanently deleted'}, 200
        now = datetime.utcnow()
        memo['deletedAt'] = now.isoformat() + 'Z'
        memo['deletedBy'] = 'server'
        memo['permanentDeleteAt'] = (now + timedelta(days=30)).isoformat() + 'Z'
        memo['updatedAt'] = now.isoformat() + 'Z'
        store.upsert(memo, variant)
        return memo, 200

    def handle_restore_memo(self, memo_id, variant, store):
        memo = store.get_one(memo_id, variant)
        if memo is None:
            return {'message': 'Memo not found'}, 404
        memo['deletedAt'] = None
        memo['deletedBy'] = None
        memo['permanentDeleteAt'] = None
        memo['updatedAt'] = _now_iso()
        store.upsert(memo, variant)
        return memo, 200
