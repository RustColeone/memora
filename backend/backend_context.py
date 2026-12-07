import os
from threading import RLock

from services.chat_store import ChatStore
from services.db import init_db
from services.db_converter import import_from_dir
from services.doc_store import DocStore
from services.frontend import FrontendService
from services.hashbook_store import HashbookStore
from services.json_store import JsonStoreService
from services.llm import create_llm_service
from services.memo_store import MemoStore, _iso_to_ms, _ms_to_iso, _now_ms
from services.memos import MemosService
from services.ocr_draft_store import OcrDraftStore
from services.ocr_reader import OcrReader
from services.operations import OperationsService
from services.operations_store import OperationsStore
from services.upload import UploadService


class BackendContext:
    def __init__(self, base_dir: str, use_server_backend: bool):
        self.base_dir = base_dir
        self.use_server_backend = use_server_backend

        # Data/upload locations are overridable (e.g. isolated dirs for tests or
        # pointing the DB at external storage) — default to base_dir/{data,uploads}.
        self.upload_folder = os.environ.get('MEMO_UPLOAD_DIR') or os.path.join(self.base_dir, 'uploads')
        self.data_dir = os.environ.get('MEMO_DATA_DIR') or os.path.join(self.base_dir, 'data')
        self.db_path = os.path.join(self.data_dir, 'memosystem.db')

        # The LLM config's pre-SQLite home, read once to migrate it.
        self.llm_config_file = os.path.join(self.data_dir, 'llm_config.json')
        self.json_backup_dir = os.path.join(self.data_dir, '.json_backups')

        self.llm_provider = os.environ.get('LLM_PROVIDER', 'gemini')
        self.openai_api_key = os.environ.get('OPENAI_API_KEY')
        self.gemini_api_key = os.environ.get('GEMINI_API_KEY')
        self.deepseek_api_key = os.environ.get('DEEPSEEK_API_KEY')
        self.anthropic_api_key = os.environ.get('ANTHROPIC_API_KEY')
        self.custom_api_key = os.environ.get('LLM_CUSTOM_API_KEY')
        self.custom_base_url = os.environ.get('LLM_CUSTOM_BASE_URL')
        self.llm_model = os.environ.get('LLM_MODEL')

        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.upload_folder, exist_ok=True)

        # ----------------------------------------------------------------
        # SQLite — primary data store
        # ----------------------------------------------------------------
        db_is_new = not os.path.exists(self.db_path)
        self.db = init_db(self.db_path)

        if db_is_new:
            # Seed from JSON files on first run
            print('📦 New database detected — importing JSON data...')
            try:
                import_from_dir(self.db, self.data_dir, mode='replace')
                print('✅ JSON data imported into SQLite')
            except Exception as exc:
                print(f'⚠️  JSON import warning: {exc}')

        # ----------------------------------------------------------------
        # Store instances
        # ----------------------------------------------------------------
        self.memo_store = MemoStore(self.db)
        # Generic JSON-document store for the Planner variant (events/todos/
        # projects/habits). Routed to by variant in _store_for_variant().
        self.planner_store = DocStore(self.db, 'planner_entries')
        # Vault items arrive already encrypted by the device; stored as-is.
        self.vault_store = DocStore(self.db, 'vault_entries')
        self.contacts_store = DocStore(self.db, 'ai_contacts')
        self.messages_store = DocStore(self.db, 'ai_messages')
        self.hashbook_store = HashbookStore(self.db, self.base_dir)
        self.chat_store_service = ChatStore(self.db)
        self.ocr_draft_store = OcrDraftStore(self.db)
        self.ops_store = OperationsStore(self.db)

        # ----------------------------------------------------------------
        # JSON store (kept only for LLM config read/write and JSON backups)
        # ----------------------------------------------------------------
        self.json_store = JsonStoreService(backup_root=self.json_backup_dir, max_backups_per_file=10)

        self.lock = RLock()

        # ----------------------------------------------------------------
        # Services
        # ----------------------------------------------------------------
        self.upload_service = UploadService(
            upload_folder=self.upload_folder,
            base_dir=self.base_dir,
            hashbook=self.hashbook_store,
            lock=self.lock,
        )

        self.operations_service = OperationsService(store=self.ops_store)

        self.memos_service = MemosService()
        self.frontend_service = FrontendService()

        # LLM config — read from SQLite settings, fall back to JSON file
        llm_cfg = self._read_llm_config_raw()
        self.llm_service = create_llm_service(
            provider=llm_cfg.get('provider') or self.llm_provider,
            openai_key=llm_cfg.get('openai_api_key') or self.openai_api_key,
            gemini_key=llm_cfg.get('gemini_api_key') or self.gemini_api_key,
            deepseek_key=llm_cfg.get('deepseek_api_key') or self.deepseek_api_key,
            model=llm_cfg.get('model') or self.llm_model,
            anthropic_key=llm_cfg.get('anthropic_api_key') or self.anthropic_api_key,
            custom_key=llm_cfg.get('custom_api_key') or self.custom_api_key,
            custom_base_url=llm_cfg.get('custom_base_url') or self.custom_base_url,
        )

        self.ocr_draft_service = self.ocr_draft_store  # unified API

        # Traditional OCR helper (best-effort; gracefully disabled if backends missing)
        self.ocr_reader = OcrReader(languages=['en'])

        print('✅ SQLite backend ready')

    def _read_llm_config_raw(self) -> dict:
        """Read LLM config from SQLite settings, falling back to JSON file."""
        val = self.chat_store_service.get_setting('llm_config')
        if val and isinstance(val, dict):
            return val
        # Fall back to JSON file (migration path)
        try:
            raw = self.json_store.read_json(self.llm_config_file, default={})
            if raw and isinstance(raw, dict):
                # Migrate into SQLite for next run
                self.chat_store_service.save_setting('llm_config', raw)
                return raw
        except Exception:
            pass
        return {}

    # Variants whose entries are JSON documents in planner_entries rather than
    # the fixed memos/finance_entries schemas.
    DOC_VARIANTS = ('planner', 'vault', 'contacts', 'messages')
    VARIANTS = ('finance', 'default', 'planner', 'vault', 'contacts', 'messages')

    @staticmethod
    def resolve_variant(req) -> str:
        variant = (req.args.get('variant') or '').strip().lower()
        if variant in BackendContext.VARIANTS:
            return variant

        header_variant = (req.headers.get('X-Memo-Variant') or '').strip().lower()
        if header_variant in BackendContext.VARIANTS:
            return header_variant

        referer = req.headers.get('Referer') or ''
        if '/FINANCE/' in referer or '/finance/' in referer:
            return 'finance'
        if '/PLANNER/' in referer or '/planner/' in referer:
            return 'planner'

        return 'default'

    def _store_for_variant(self, variant: str):
        """Return the authoritative entry store for a variant.

        Doc-shaped variants (planner) use the generic JSON DocStore; memo and
        finance use the fixed-schema MemoStore. Both expose the same
        variant-agnostic interface, so callers don't special-case.
        """
        extra = {'vault': self.vault_store, 'contacts': self.contacts_store, 'messages': self.messages_store}
        if variant in extra:
            return extra[variant]
        return self.planner_store if variant in self.DOC_VARIANTS else self.memo_store

    def get_llm_config(self) -> dict:
        """Return current LLM config dict (including keys for internal use)."""
        with self.lock:
            return self._read_llm_config_raw()

    def provider_keys(self, cfg: dict = None) -> dict:
        """Claude and custom-provider settings: saved config first, then env."""
        cfg = cfg if cfg is not None else self.get_llm_config()
        return {
            'anthropic_api_key': cfg.get('anthropic_api_key') or self.anthropic_api_key,
            'custom_api_key': cfg.get('custom_api_key') or self.custom_api_key,
            'custom_base_url': cfg.get('custom_base_url') or self.custom_base_url,
        }

    def save_llm_config(self, config: dict):
        """Persist LLM config and reinitialise the service."""
        with self.lock:
            self.chat_store_service.save_setting('llm_config', config)
        self.reload_llm_service(config)

    def reload_llm_service(self, config: dict = None):
        """Re-create llm_service from the given config (or re-read from file)."""
        if config is None:
            config = self.get_llm_config()
        self.llm_service = create_llm_service(
            provider=config.get('provider') or self.llm_provider,
            openai_key=config.get('openai_api_key') or self.openai_api_key,
            gemini_key=config.get('gemini_api_key') or self.gemini_api_key,
            deepseek_key=config.get('deepseek_api_key') or self.deepseek_api_key,
            model=config.get('model') or self.llm_model,
            anthropic_key=config.get('anthropic_api_key') or self.anthropic_api_key,
            custom_key=config.get('custom_api_key') or self.custom_api_key,
            custom_base_url=config.get('custom_base_url') or self.custom_base_url,
        )

    def get_llm_config_safe(self) -> dict:
        """Return LLM config with keys redacted (safe to send to frontend)."""
        cfg = self.get_llm_config()
        provider = cfg.get('provider') or self.llm_provider or 'gemini'
        is_deepseek = provider.lower() == 'deepseek'
        # ocr_enabled: always True for deepseek, else persisted value (default False)
        ocr_enabled = True if is_deepseek else bool(cfg.get('ocr_enabled', False))
        return {
            'provider': provider,
            'model': cfg.get('model') or '',
            'ocr_enabled': ocr_enabled,
            'gemini_key_set': bool(cfg.get('gemini_api_key') or self.gemini_api_key),
            'openai_key_set': bool(cfg.get('openai_api_key') or self.openai_api_key),
            'deepseek_key_set': bool(cfg.get('deepseek_api_key') or self.deepseek_api_key),
            'anthropic_key_set': bool(cfg.get('anthropic_api_key') or self.anthropic_api_key),
            'custom_key_set': bool(cfg.get('custom_api_key') or self.custom_api_key),
            'custom_base_url': cfg.get('custom_base_url') or self.custom_base_url or '',
        }

    def journal_operation(self, op_type: str, entry_id: str, variant: str, data=None):
        """Append a sync operation to the log for a server-side CRUD mutation.

        The CRUD path has already written the authoritative entry store; this
        records the change in the operation log so sync clients pull it too.
        Keeps the operation log the single, complete sync journal.
        """
        if not entry_id:
            return
        op = {'type': op_type, 'entryId': entry_id, 'deviceId': 'server'}
        if data is not None:
            op['data'] = data
        try:
            self.operations_service.append_operation(op, variant)
        except Exception as exc:
            print(f"⚠️ Failed to journal {op_type} for {entry_id}: {exc}")

    def apply_operation_to_memos(self, op, variant: str):
        """Apply a single sync operation to the authoritative entry store.

        Incremental by design: each op touches only its own entry, so entries
        created through other paths (e.g. the CRUD API) are never dropped.

        Last write wins by *edit time* (the op's timestamp, set on the device
        when the edit was made), not by arrival order:
          - an op older than the entry's last change is stale and not applied;
          - an edit newer than a delete brings the entry back;
          - an edit or delete for an entry the server does not have is missing.
        Returns (verdict, entry): 'applied', 'stale' (entry = current server
        copy, so the device can adopt it) or 'missing'. A stale or missing op
        must not be logged, so every device keeps replaying the same history.
        """
        op_type = op.get('type')
        entry_id = op.get('entryId')
        if not entry_id:
            return 'missing', None
        store = self._store_for_variant(variant)
        with self.lock:
            existing = store.get_one(entry_id, variant)
            edit_ms = int(op.get('timestamp') or 0)
            if existing is not None and op_type in ('create', 'update', 'delete'):
                last_ms = max(_iso_to_ms(existing.get('updatedAt')) or 0, _iso_to_ms(existing.get('deletedAt')) or 0)
                if edit_ms and edit_ms < last_ms:
                    return 'stale', existing
            stamp = _ms_to_iso(edit_ms) if edit_ms else None
            if op_type == 'create':
                data = dict(op.get('data') or {})
                data['id'] = entry_id
                if stamp:
                    data['updatedAt'] = stamp
                store.upsert(data, variant)
                return 'applied', None
            if existing is None:
                return 'missing', None
            if op_type == 'update':
                fields = dict(op['data']) if op.get('data') is not None else (
                    {op['field']: op.get('value')} if op.get('field') is not None else {})
                if existing.get('deletedAt'):
                    # The edit is newer than the delete: it wins, so the entry is
                    # restored. Logging the restore keeps every device in step.
                    fields.update({'deletedAt': None, 'deletedBy': None, 'permanentDeleteAt': None})
                    op['data'] = dict(op.get('data') or {}, deletedAt=None, deletedBy=None)
                    if op.get('field') is not None:
                        op['data'][op['field']] = op.get('value')
                        op['field'] = op['value'] = None
                store.upsert({**existing, **fields, 'id': entry_id, 'updatedAt': stamp or _ms_to_iso(_now_ms())}, variant)
            elif op_type == 'delete':
                store.upsert({**existing, 'id': entry_id, 'deletedAt': stamp or _ms_to_iso(_now_ms()),
                              'deletedBy': op.get('deviceId') or 'unknown',
                              'updatedAt': stamp or _ms_to_iso(_now_ms())}, variant)
            elif op_type == 'addImage':
                if op.get('url'):
                    images = list(existing.get('images') or [])
                    if op['url'] not in images:
                        images.append(op['url'])
                    store.update_fields(entry_id, {'images': images}, variant)
            elif op_type == 'addAttachment':
                if op.get('attachment'):
                    attachments = list(existing.get('attachments') or [])
                    if op['attachment'] not in attachments:
                        attachments.append(op['attachment'])
                    store.update_fields(entry_id, {'attachments': attachments}, variant)
            return 'applied', None

    def store_for_variant(self, variant: str):
        """Public accessor for the entry store (callers hold self.lock)."""
        return self._store_for_variant(variant)

    # Columns that can point at an upload: entry images and attachments, and
    # the JSON of planner items, AI contacts (avatars) and chat messages.
    _UPLOAD_REF_COLUMNS = (('memos', 'images'), ('memos', 'attachments'),
                           ('finance_entries', 'images'), ('finance_entries', 'attachments'),
                           ('planner_entries', 'data'), ('ai_contacts', 'data'), ('ai_messages', 'data'))

    def upload_url_in_use(self, url: str, exclude_id=None) -> bool:
        """True when any entry other than *exclude_id* still points at *url*
        (as /uploads/... or uploads/...), searched in SQL rather than a Python
        loop over every entry."""
        needle = url.lstrip('/') + '"'   # the JSON string's end: matches /uploads/x and uploads/x
        for table, column in self._UPLOAD_REF_COLUMNS:
            row = self.db.fetchone(
                f"SELECT 1 FROM {table} WHERE id != ? AND instr({column}, ?) > 0 LIMIT 1",
                [exclude_id or '', needle])
            if row:
                return True
        return False

    def get_memos_for_variant(self, variant: str):
        with self.lock:
            return self._store_for_variant(variant).get_all(variant)
