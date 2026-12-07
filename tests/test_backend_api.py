"""
Backend HTTP API smoke tests — drives the real Flask blueprints against an
isolated temp DB (the live data/memosystem.db is never touched).

Run:  python tests/test_backend_api.py
Exits non-zero on the first failure.
"""

import io
import os
import sys
import zipfile

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

import json

from flask import Flask, jsonify, request

from api import (
    create_chat_blueprint,
    create_config_blueprint,
    create_export_blueprint,
    create_memo_blueprint,
    create_operations_blueprint,
    create_upload_blueprint,
)
from api.upload_routes import UPLOAD_COOKIE
from services.sync_auth import SyncAuth
# Reuse the isolated-context fixture from the sync suite.
from test_backend_sync import make_context

_checks = 0


def check(cond, label):
    global _checks
    _checks += 1
    if cond:
        print(f"  ok   {label}")
    else:
        print(f"  FAIL {label}")
        raise SystemExit(1)


def make_client(ctx):
    app = Flask(__name__)
    app.config["UPLOAD_FOLDER"] = ctx.upload_folder
    app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024
    app.register_blueprint(create_config_blueprint(ctx))
    app.register_blueprint(create_memo_blueprint(ctx))
    app.register_blueprint(create_operations_blueprint(ctx))
    app.register_blueprint(create_export_blueprint(ctx))
    app.register_blueprint(create_chat_blueprint(ctx))
    app.register_blueprint(create_upload_blueprint(ctx, app))
    return app.test_client()


def _png(width=400, height=300):
    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGB", (width, height), (200, 30, 30)).save(buf, "PNG")
    return buf.getvalue()


def _zip(bundle):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("memosystem.json", json.dumps(bundle))
    return buf.getvalue()


def _import(c, content, name="memosystem_backup.zip"):
    return c.post("/api/db/import", data={"file": (io.BytesIO(content), name), "mode": "merge"},
                  content_type="multipart/form-data")


def test_config_and_memo_crud():
    print("test_config_and_memo_crud")
    ctx, base = make_context()
    try:
        c = make_client(ctx)

        r = c.get("/api/config")
        check(r.status_code == 200, "GET /api/config -> 200")
        check("server" in (r.get_json() or {}), "config exposes a 'server' flag")

        r = c.get("/api/memos")
        check(r.status_code == 200 and isinstance(r.get_json(), list), "GET /api/memos -> list")
        n0 = len(r.get_json())

        image_meta = {"uploads/2026-08/photo.jpg": {"embeddedBackup": "ZXhpZg=="}}
        r = c.post("/api/memos", json={"description": "api test", "category": "T", "tags": ["x"], "imageMeta": image_meta})
        check(r.status_code == 201, "POST /api/memos -> 201")
        new_id = r.get_json()["id"]
        check(r.get_json().get("imageMeta") == image_meta, "per-image metadata persisted on create")
        check(len(c.get("/api/memos").get_json()) == n0 + 1, "memo count increased by 1")

        r = c.put(f"/api/memos/{new_id}", json={"description": "api edited"})
        check(r.status_code == 200, "PUT /api/memos/<id> -> 200")
        edited = ctx.memo_store.get_one(new_id, "default")
        check(edited["description"] == "api edited", "edit persisted")

        r = c.delete(f"/api/memos/{new_id}")
        check(r.status_code == 200, "DELETE /api/memos/<id> -> 200")
        check(ctx.memo_store.get_one(new_id, "default")["deletedAt"] is not None, "soft-deleted")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_operations_push_pull():
    print("test_operations_push_pull")
    ctx, base = make_context()
    try:
        c = make_client(ctx)
        payload = {"operations": [
            {"type": "create", "entryId": "api-op-1", "clientOpId": "api-1",
             "data": {"description": "via op", "category": "c", "tags": []}},
        ]}
        r = c.post("/api/operations/push", json=payload)
        check(r.status_code == 200, "POST /api/operations/push -> 200")
        check(r.get_json()["operations"][0]["duplicate"] is False, "op accepted")

        r = c.get("/api/operations/pull?sinceOpId=0")
        check(r.status_code == 200, "GET /api/operations/pull -> 200")
        ops = r.get_json()["operations"]
        check(any(o["entryId"] == "api-op-1" for o in ops), "pushed op is pulled back")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_db_export_import():
    print("test_db_export_import")
    ctx, base = make_context()
    try:
        c = make_client(ctx)

        r = c.get("/api/db/export?format=zip")
        check(r.status_code == 200 and r.mimetype == "application/zip", "export?format=zip -> zip")
        with zipfile.ZipFile(io.BytesIO(r.data)) as zf:
            check("memosystem.json" in zf.namelist(), "zip contains the JSON envelope")
        zip_bytes = r.data

        # One way out: no JSON dump, no database file, and an unknown format is
        # refused instead of falling through to a raw database download.
        for fmt in ("json", "db", "sqlite", "anything"):
            r = c.get("/api/db/export?format=" + fmt)
            check(r.status_code == 400 and r.mimetype == "application/json", f"export?format={fmt} -> 400, no download")

        # Re-import the ZIP (merge) — idempotent, must not error.
        r = _import(c, zip_bytes)
        check(r.status_code == 200 and r.get_json().get("success"), "POST /api/db/import (zip) -> success")

        # One way back: a database file is refused with the app's plain sentence,
        # whatever its name; anything else that is not a backup ZIP is refused too.
        before = len(c.get("/api/memos").get_json())
        with open(ctx.db_path, "rb") as f:
            raw_db = f.read()
        db_message = "This is a database file, not a backup. Restore a backup made with Export backup."
        for name in ("memosystem.db", "backup.zip"):
            r = _import(c, raw_db, name)
            check(r.status_code == 400 and r.get_json()["error"] == db_message, f"a database file named {name} is refused plainly")
        r = _import(c, b"PK\x03\x04 not really", "copy.db")
        check(r.status_code == 400 and r.get_json()["error"] == db_message, "a .db file name is refused as a database file")
        r = _import(c, json.dumps({"version": 1, "memos": []}).encode(), "memosystem_backup.json")
        check(r.status_code == 400 and "not a backup" in r.get_json()["error"], "a JSON dump is not accepted as a backup")
        check(len(c.get("/api/memos").get_json()) == before, "refused imports change nothing")

        # A malformed backup is a 400, not a server error.
        for label, bundle in (("non-dict operations", {"version": 1, "operations": [1, "x"]}),
                              ("non-dict hashbook entries", {"version": 1, "hashbook": {"abc": 5}}),
                              ("non-list docs", {"version": 1, "docs": {"vault": "nope"}}),
                              ("non-dict chat", {"version": 1, "chat": ["x"]})):
            r = _import(c, _zip(bundle))
            check(r.status_code == 400 and r.get_json().get("error"), f"import with {label} -> 400")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_agent_endpoint_graceful():
    print("test_agent_endpoint_graceful")
    ctx, base = make_context()
    try:
        # The old direct-write agent moved to the Agent API (tests/test_agent_api.py);
        # its route stays only to point callers there.
        ctx.openai_api_key = ctx.deepseek_api_key = ctx.gemini_api_key = None
        ctx.save_llm_config({"provider": "gemini"})
        c = make_client(ctx)

        r = c.post("/api/chat/agent", json={"message": "hello"})
        check(r.status_code == 410 and "/api/agent/v1/chat" in r.get_json()["message"], "POST /api/chat/agent -> 410, moved to the Agent API")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def _make_gated_client(ctx):
    """A Flask app wired with the same sync-auth before_request as server.py."""
    app = Flask(__name__)
    app.config["UPLOAD_FOLDER"] = ctx.upload_folder
    app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024

    @app.before_request
    def _gate():
        if not ctx.sync_auth.required:
            return None
        path = request.path or ""
        if not path.startswith("/api/") or path == "/api/config":
            return None
        if not ctx.sync_auth.check(request.headers.get("X-Sync-Password", "")):
            return jsonify({"error": "auth_required"}), 401
        return None

    app.register_blueprint(create_config_blueprint(ctx))
    app.register_blueprint(create_memo_blueprint(ctx))
    app.register_blueprint(create_upload_blueprint(ctx, app))
    return app.test_client()


def test_sync_auth_gate():
    print("test_sync_auth_gate")
    ctx, base = make_context()
    try:
        # Configure a password the way the docs describe: data/sync_auth.json.
        with open(os.path.join(ctx.data_dir, "sync_auth.json"), "w", encoding="utf-8") as f:
            json.dump({"password": "s3cret"}, f)
        ctx.sync_auth = SyncAuth(ctx.data_dir)
        c = _make_gated_client(ctx)

        r = c.get("/api/config")
        check(r.status_code == 200, "GET /api/config open even when gated")
        check(r.get_json().get("authRequired") is True, "config advertises authRequired=true")

        check(c.get("/api/memos").status_code == 401, "GET /api/memos -> 401 without password")
        check(c.get("/api/memos", headers={"X-Sync-Password": "wrong"}).status_code == 401,
              "wrong password -> 401")
        r = c.get("/api/memos", headers={"X-Sync-Password": "s3cret"})
        check(r.status_code == 200 and isinstance(r.get_json(), list),
              "correct password -> 200 + list")

        # uploads: blocked without credentials, allowed via header / cookie / token
        up = "/uploads/2099-01-01/fake.txt"
        check(c.get(up).status_code == 401, "GET /uploads -> 401 without credentials")
        check(c.get(up, headers={"X-Sync-Password": "s3cret"}).status_code == 200,
              "GET /uploads -> 200 with header")
        token = ctx.sync_auth.make_upload_token()
        check(c.get(up + "?t=" + token).status_code == 200, "GET /uploads -> 200 with ?t= token")
        check(c.get(up + "?t=999.deadbeef").status_code == 401, "GET /uploads -> 401 with bad token")

        # session endpoint mints the image cookie (only reachable when authed)
        r = c.post("/api/uploads/session", headers={"X-Sync-Password": "s3cret"})
        check(r.status_code == 200, "POST /api/uploads/session -> 200")
        check(UPLOAD_COOKIE in r.headers.get("Set-Cookie", ""), "session sets the upload cookie")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_sync_auth_open_when_unset():
    print("test_sync_auth_open_when_unset")
    ctx, base = make_context()
    try:
        ctx.sync_auth = SyncAuth(ctx.data_dir)  # no file, no env -> open
        check(ctx.sync_auth.required is False, "no password configured -> not required")
        c = _make_gated_client(ctx)
        check(c.get("/api/memos").status_code == 200, "GET /api/memos -> 200 (open, no gate)")
        check(c.get("/api/config").get_json().get("authRequired") is False,
              "config advertises authRequired=false")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_bad_input_is_400():
    print("test_bad_input_is_400")
    ctx, base = make_context()
    try:
        c = make_client(ctx)
        r = c.post("/api/memos", json=[{"description": "a list"}])
        check(r.status_code == 400, "POST /api/memos with a JSON list -> 400")
        memo_id = c.post("/api/memos", json={"description": "x"}).get_json()["id"]
        check(c.put(f"/api/memos/{memo_id}", json=["x"]).status_code == 400, "PUT /api/memos/<id> with a JSON list -> 400")
        r = c.post("/api/operations/push", json=[{"type": "create"}])
        check(r.status_code == 400, "push with a JSON list -> 400")
        r = c.post("/api/operations/push", json={"operations": "nope"})
        check(r.status_code == 400, "push with operations that is not a list -> 400")
        r = c.post("/api/operations/push", json={"operations": [1]})
        check(r.status_code == 400 and r.get_json()["failures"], "push with a non-object operation -> 400 with failures")
        r = c.post("/api/operations/push", json={"operations": [{"type": "explode", "entryId": "x"}]})
        check(r.status_code == 400, "push with an unknown operation type -> 400")
        check(c.get("/api/operations/pull?sinceOpId=abc").status_code == 400, "pull with sinceOpId=abc -> 400")
        check(c.get("/api/operations/pull?sinceOpId=0&limit=ten").status_code == 400, "pull with limit=ten -> 400")
        check(c.get("/api/operations/pull?sinceOpId=0&limit=10").status_code == 200, "a well-formed pull still works")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_uploads_served_safely():
    print("test_uploads_served_safely")
    ctx, base = make_context()
    try:
        c = make_client(ctx)
        folder = os.path.join(ctx.upload_folder, "2099-02-02")
        os.makedirs(folder, exist_ok=True)
        files = {"photo.png": _png(), "page.html": b"<script>alert(1)</script>", "pic.svg": b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
                 "doc.pdf": b"%PDF-1.4 fake", "clip.mp3": b"ID3fake", "film.mp4": b"fake", "notes.txt": b"hello", "blob": b"no extension"}
        for name, content in files.items():
            with open(os.path.join(folder, name), "wb") as f:
                f.write(content)
        for name in files:
            r = c.get("/uploads/2099-02-02/" + name)
            check(r.status_code == 200 and r.headers.get("X-Content-Type-Options") == "nosniff", f"{name}: served with nosniff")
            inline = name in ("photo.png", "doc.pdf", "clip.mp3", "film.mp4")
            disposition = r.headers.get("Content-Disposition", "")
            if inline:
                check("attachment" not in disposition and "Content-Security-Policy" not in r.headers, f"{name}: opens inline")
            else:
                check(disposition.startswith("attachment") and r.headers.get("Content-Security-Policy") == "sandbox",
                      f"{name}: downloads in a sandbox instead of opening as a page")
            r.close()
        r = c.get("/uploads/2099-02-02/photo.png?w=240")
        check(r.status_code == 200 and r.mimetype == "image/jpeg" and r.headers.get("X-Content-Type-Options") == "nosniff"
              and "attachment" not in r.headers.get("Content-Disposition", ""), "a thumbnail is an inline JPEG with nosniff")
        r.close()
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


def test_thumbnails_and_shared_files_are_cleaned_up():
    print("test_thumbnails_and_shared_files_are_cleaned_up")
    ctx, base = make_context()
    try:
        c = make_client(ctx)
        png = _png()
        first = c.post("/api/upload", data={"file": (io.BytesIO(png), "photo.png")}, content_type="multipart/form-data").get_json()
        second = c.post("/api/upload", data={"file": (io.BytesIO(png), "again.png")}, content_type="multipart/form-data").get_json()
        url = first["url"]
        check(second["duplicate"] and second["url"] == url, "the same bytes uploaded twice share one file")
        path = os.path.join(ctx.base_dir, url.lstrip("/"))
        rel = url[len("/uploads/"):]
        thumbs = os.path.join(ctx.upload_folder, ".thumbs")

        # Only the widths the app asks for are made; any other is served the next size up.
        for width in ("160", "250", "99999", "-5", "abc"):
            c.get(url + "?w=" + width).close()
        made = sorted(os.listdir(thumbs))
        check(made == ["160", "320"], f"thumbnails only at the app's widths (made {made})")
        r = c.get(url + "?w=abc")
        check(r.status_code == 200 and r.mimetype == "image/png", "a nonsense width serves the original")
        r.close()

        a = c.post("/api/memos", json={"description": "A", "images": [url]}).get_json()["id"]
        b = c.post("/api/memos", json={"description": "B", "images": [url]}).get_json()["id"]
        check(c.delete(f"/api/memos/{a}?permanent=true").status_code == 200, "permanently delete the first entry")
        check(os.path.exists(path), "the file stays while another entry shows it")
        check(c.delete(f"/api/memos/{b}?permanent=true").status_code == 200, "permanently delete the second entry")
        check(not os.path.exists(path), "the last entry to let go removes the shared file")
        check(not any(os.path.exists(os.path.join(thumbs, w, rel + ".jpg")) for w in ("160", "320")), "its thumbnails go with it")
        check(ctx.db.fetchone("SELECT 1 FROM hashbook WHERE stored_path=?", [url]) is None, "and its hashbook record")

        # Attachments are files too: a permanent delete removes them.
        doc = c.post("/api/upload", data={"file": (io.BytesIO(b"%PDF-1.4 receipt"), "receipt.pdf")}, content_type="multipart/form-data").get_json()["url"]
        doc_path = os.path.join(ctx.base_dir, doc.lstrip("/"))
        m = c.post("/api/memos", json={"description": "with a PDF", "attachments": [
            {"name": "receipt.pdf", "url": doc, "storedPath": doc.lstrip("/"), "type": "application/pdf"}]}).get_json()["id"]
        c.delete(f"/api/memos/{m}?permanent=true")
        check(not os.path.exists(doc_path), "a permanent delete removes the entry's attachments")

        # Dropping an attachment in an edit releases it too.
        doc2 = c.post("/api/upload", data={"file": (io.BytesIO(b"%PDF-1.4 other"), "other.pdf")}, content_type="multipart/form-data").get_json()["url"]
        m2 = c.post("/api/memos", json={"description": "edit", "attachments": [{"name": "other.pdf", "url": doc2, "type": "application/pdf"}]}).get_json()["id"]
        c.put(f"/api/memos/{m2}", json={"attachments": []})
        check(not os.path.exists(os.path.join(ctx.base_dir, doc2.lstrip("/"))), "an edit that drops an attachment removes its file")

        # A file a chat message (or planner item) still points at is kept.
        pic = c.post("/api/upload", data={"file": (io.BytesIO(_png(50, 50)), "chat.png")}, content_type="multipart/form-data").get_json()["url"]
        ctx.messages_store.upsert({"id": "msg-1", "kind": "message", "images": [pic.lstrip("/")]})
        n = c.post("/api/memos", json={"description": "shares a chat photo", "images": [pic]}).get_json()["id"]
        c.delete(f"/api/memos/{n}?permanent=true")
        check(os.path.exists(os.path.join(ctx.base_dir, pic.lstrip("/"))), "a file a chat message still shows is kept")
    finally:
        import shutil
        shutil.rmtree(base, ignore_errors=True)


if __name__ == "__main__":
    test_config_and_memo_crud()
    test_operations_push_pull()
    test_db_export_import()
    test_bad_input_is_400()
    test_uploads_served_safely()
    test_thumbnails_and_shared_files_are_cleaned_up()
    test_agent_endpoint_graceful()
    test_sync_auth_gate()
    test_sync_auth_open_when_unset()
    print(f"\nAll backend API smoke checks passed ({_checks} assertions).")
