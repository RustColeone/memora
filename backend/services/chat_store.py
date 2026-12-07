"""
services/chat_store.py — the `settings` table: small JSON values by key.

Holds the server's AI settings (llm_config) and agent tokens. (The old server
chat window that also kept its messages here is gone; its chat_messages rows
still travel in backups, see services/db_converter.py.)

Public interface:
  store.get_setting(key)         -> parsed JSON value or None
  store.save_setting(key, value) -> None
"""

import json
from typing import Any, Optional

from services.db import Database


def _j(obj) -> Optional[str]:
    if obj is None:
        return None
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def _p(text: Optional[str]) -> Any:
    if text is None:
        return None
    try:
        return json.loads(text)
    except (json.JSONDecodeError, TypeError):
        return None


class ChatStore:
    """Reads and writes JSON values in the `settings` table."""

    def __init__(self, db: Database):
        self._db = db

    def get_setting(self, key: str) -> Any:
        row = self._db.fetchone("SELECT value FROM settings WHERE key=?", [key])
        return _p(row["value"]) if row else None

    def save_setting(self, key: str, value: Any):
        self._db.execute(
            "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            [key, _j(value)],
        )
