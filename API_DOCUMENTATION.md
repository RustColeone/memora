# Memo System API Documentation

## Overview
This project exposes:
- HTTP API endpoints via Flask blueprints under `api/`
- Internal service-layer APIs in the `services/` package

The backend is variant-aware (`default` and `finance`). Variant can be selected by:
1. Query param: `?variant=finance|default`
2. Header: `X-Memo-Variant: finance|default`
3. Referer heuristic containing `/finance/`

## HTTP API

### Config
- `GET /api/config`
  - Response: `{ "server": boolean, "authRequired": boolean, "collections": [...], "ai": { "available": boolean, "vision"?: boolean } }`
  - `ai` says whether AI contacts can use this server's own AI (`POST /api/ai/step`); it never includes a key.

### Agent API (outside agents)
For programs that act for you — say, one that reads receipts from your mailbox. Each agent gets its own token
instead of the sync password, with a level per page (`notes`, `spending`, `plans`):

| level | may |
|---|---|
| `read` | search and open items (Safe notes are never shown) |
| `propose` | read, and send changes as **cards** that wait for a tap in the app |
| `write` | read, propose, and add items directly |

Make tokens on the server (the token is shown once; only its hash is stored):

```sh
memora-server token create "Mailbox receipts" --spending propose --notes read
memora-server token list
memora-server token revoke <id>
```

or with the sync password: `GET /api/agent-tokens`, `POST /api/agent-tokens {name, scopes: {page: level}}`,
`DELETE /api/agent-tokens/<id>`.

Every Agent API call sends `Authorization: Bearer mk_…`:

- `GET /api/agent/v1/me` → `{ name, scopes }`
- `GET /api/agent/v1/search?q=&page=&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=25` → `{ count, total, items: [{ page, id, … }] }`
- `GET /api/agent/v1/items/<page>/<id>` → the item
- `POST /api/agent/v1/proposals` (propose) → `{ messageId, cards }`

  ```json
  { "message": "Found 2 receipts in your mailbox.",
    "actions": [
      { "type": "create", "page": "spending", "items": [{ "description": "Menya Kouji", "total": 31.85, "category": "Food", "date": "2026-10-17" }] },
      { "type": "update", "page": "spending", "ids": ["f1"], "change": { "addTags": ["receipt"] } },
      { "type": "delete", "page": "notes", "ids": ["n9"], "reason": "duplicate" },
      { "type": "reminder", "page": "plans", "items": [{ "kind": "event", "title": "Pay the bill", "date": "2026-10-30", "start": "09:00" }] } ] }
  ```
  The app shows a thread from the agent with one card per action; nothing changes until someone taps it, and
  deletes only go to the Bin. `create` items: notes `{description, category, tags}`, spending
  `{description, total, tax, category, date, tags, items:[{name, amount, unitPrice, totalPrice}]}`, plans
  `{kind: "todo", title, due}` or `{kind: "event", title, date, start, end, description}`. `update` changes:
  `addTags, removeTags, category, done, text, total, date`. Unknown fields are dropped.
- `POST /api/agent/v1/entries {page, item}` (write) → `{ id }`; the item is marked `source: "agent:<name>"`.
- `POST /api/agent/v1/chat {message}` (propose) → `{ reply, cards }`: plain language through this server's AI, which
  can only look at the token's pages and whose changes arrive as cards.

`POST /api/chat/agent`, which changed entries directly behind only the sync password, now answers `410` and points here.

### Server AI for AI contacts
- `POST /api/ai/step`
  - One step of an AI contact that uses this server's AI: `{ system, tools, messages }` → the model's
    reply and tool calls. The tools run on the device; changes come back as cards. Provider failures
    answer `502` with a message, never a bare `500`.

The old server chat window (`GET/POST/DELETE /api/chat`, `/api/chat/summaries`, `/api/chat/close`,
`/api/chat/create-entry`) is gone; chats live in the app as AI contacts and sync as the `messages`
collection.

### Memos
- `GET /api/memos`
  - Returns all memos for current variant.
- `POST /api/memos`
  - Creates a memo (a JSON object; anything else is `400`); server injects missing `id`, `createdAt`, `updatedAt`.
- `PUT /api/memos/<memo_id>`
  - Updates memo by id (a JSON object of changed fields; anything else is `400`). Images or attachments
    the edit drops are let go (see Uploads).
- `DELETE /api/memos/<memo_id>?permanent=true|false`
  - Soft delete by default; permanent delete when `permanent=true` also lets go of the entry's images and
    attachments (see Uploads).

Each change is written to the sync log while the server still holds its lock, so the log's order is the
order changes were applied.
- `POST /api/memos/<memo_id>/restore`
  - Restores soft-deleted memo.

### Operations (Event Sourcing)
- `POST /api/operations/push`
  - Body `{ "operations": [ ... ] }`; pushes client operations and returns server-assigned op ids.
  - A body that is not an object, `operations` that is not a list, or a malformed operation (not an
    object, unknown `type`, no `entryId`) is the sender's error: `400`, with the bad ones in `failures`.
    A failure on the server's side is `500`.
- `GET /api/operations/pull?sinceOpId=<int>[&limit=<int>&snapshotOffset=<int>&snapshotId=<int>]`
  - Pulls operations after op id, or snapshot+ops when client is behind snapshot.
  - Parameters that are not whole numbers answer `400`.
- `POST /api/operations/compact`
  - Request body: `{ "keepDays": number }` (optional, default 30)
  - Compacts old operations into snapshot.

### Uploads
- `POST /api/upload`
  - Supports:
    - `multipart/form-data` with `file`
    - JSON body with base64 payload (`file`, `filename`, optional `type`)
  - Response includes:
    - `url`, `duplicate`, `hash`, and on new upload `size`
- `GET /uploads/<path:filename>[?w=<width>]`
  - Serves uploaded files, always with `X-Content-Type-Options: nosniff`. Raster images, PDFs, audio
    and video open inline; anything else (HTML, SVG, text, unknown types) is sent as
    `Content-Disposition: attachment` with `Content-Security-Policy: sandbox`, so an uploaded page
    cannot run script on the server's address.
  - `?w=` returns a cached JPEG thumbnail. Widths are the ones the app asks for (160, 200, 240, 320);
    any other width gets the next size up (320 at most). Thumbnails live in `uploads/.thumbs/` and are
    removed with their image; they are never part of a backup.
- Letting go of a file: the hashbook counts how many uploads handed out the same file (duplicates share
  one). Each entry that drops it takes one off; while another entry, planner item, AI contact or chat
  message still points at it the file stays, and the last one to let go removes it.

### Backup and restore
One backup format, the same one the app makes (see `BACKUP_AND_RESTORE_RULES.md` in the apps folder):
a ZIP with `memosystem.json` (the records), `uploads/...` (every uploaded file) and `manifest.json`
(size and SHA-256 of each member).

- `GET /api/db/export?format=zip`
  - Downloads the backup. `format` may be left out; any other value is `400` (no JSON dump, no
    database-file download).
  - `memosystem.json` carries `memos` (with `safe`), `finance` (with `sheet`, store/payment/notes,
    `imageMeta`), `planner`, `docs` (`vault` still encrypted, `contacts`, `messages`), `chat`
    (`{variant: [{id, role, content, ts}]}`) and `savedSearches`, in the app's format, plus the sync log
    and hashbook, which the app ignores. It leaves out this server's setup: sync password, upload-token
    key and AI keys.
- `POST /api/db/import`
  - Multipart form-data: `file` (one per part of a backup set) and `mode` (`merge`, default, or
    `replace`).
  - Takes only a backup ZIP. A database file is refused with "This is a database file, not a backup.
    Restore a backup made with Export backup."; any other file with "This is not a backup made with
    Export backup." A malformed backup is `400`. Nothing changes unless the whole set verifies.
  - A section a backup does not have (made before it existed) is left as it is; an explicit empty
    section means empty. Older server backups (old `chat`/`chat_finance` format) still restore; the AI
    keys some of them carry are not restored.

### Frontend routes
- `GET /`
- `GET /index.html`
- `GET /finance`
- `GET /finance.html`

---

## Service-layer API (`services/`)

## Core services

### `MemosService` (`services/memos.py`)
- `handle_get_all_memos(variant, get_memos_for_variant)`
- `handle_create_memo(payload, variant, store)`
- `handle_update_memo(memo_id, updated_data, variant, store, url_in_use, release)`
- `handle_delete_memo(memo_id, permanent, variant, store, url_in_use, release)`
- `handle_restore_memo(memo_id, variant, store)`
- `upload_urls(entry)` — the `/uploads/...` files an entry's images and attachments point at.

### `OperationsService` (`services/operations.py`)
- `append_operation(operation, variant)`
- `handle_push_operations(payload, variant, apply_op=None)`
- `handle_pull_operations(since_op_id, variant, limit=None, snapshot_offset=0, snapshot_id=None)`
- `handle_compact_operations(payload, variant)`
- `rebuild_state_from_operations(variant, up_to_op_id=None)`

### `UploadService` (`services/upload.py`)
- `handle_upload_request(req, use_server_backend)`
- `delete_upload_url(image_url, still_used=False)` — one entry lets go of a file (see Uploads above).

### `BackupService` (`services/backup.py`)
- `handle_portable_backup(db, upload_folder, lock=None)` — the backup ZIP (`services/db_converter.py`
  `export_to_zip`); restore is `import_from_zips`.

### `FrontendService` (`services/frontend.py`)
- `index_template()`
- `finance_template()`

### `JsonStoreService` (`services/json_store.py`)
- `ensure_file(path, default, schema_version=1)`
- `read_json(path, default)`
- `write_json(path, obj, schema_version=1)`

### `LLMService` + factory (`services/llm.py`)
- `create_llm_service(provider=None, openai_key=None, gemini_key=None, model=None)`
- `LLMService.analyze_files_for_entry(file_paths, user_message, variant='default', base_dir='.')`

## AI services
- `services/ai_step.py` — `POST /api/ai/step`.
- `services/agent.py` — the Agent API's chat.
- `services/chat_reply.py` — `generate_llm_reply(...)`, a plain reply from the configured provider.

## Upload helper services
- `HashbookStore` (`services/hashbook_store.py`)
  - Hash-based dedup bookkeeping and reference counting.
- `parse_upload_file_from_request` (`services/upload_request.py`)
  - Normalizes multipart and base64 JSON request formats.
- `services/thumbnails.py` — `get_or_create_thumbnail`, `delete_thumbnails`.

---

## Imports
Import from the module, e.g. `from services.upload import UploadService`; `services/__init__.py`
re-exports nothing.

---

## Notes
- Server backend toggle: `USE_SERVER_BACKEND=true|false`
- Optional LLM env vars: `OPENAI_API_KEY`, `GEMINI_API_KEY`, `LLM_MODEL`
- Upload endpoint currently accepts all file types; apply validation in `services/upload_request.py` if needed.
