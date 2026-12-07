"""Map an /uploads/... URL to its file, never outside the uploads folder.

Entry images, attachments and OCR inputs carry URLs that clients write, so a
URL such as /uploads/../data/memosystem.db must not reach a file elsewhere on
the server. Every reader or deleter of an upload goes through this.

The folder is the server's upload folder (ctx.upload_folder: <base>/uploads by
default, or MEMO_UPLOAD_DIR), the same one /uploads is served from."""
import os


def upload_url_to_path(url, upload_folder):
    """The local path for an /uploads/... URL, or None when the URL is not an
    upload or resolves outside the upload folder."""
    if not isinstance(url, str) or not url.startswith('/uploads/') or not upload_folder:
        return None
    root = os.path.realpath(upload_folder)
    full = os.path.realpath(os.path.join(root, url[len('/uploads/'):]))
    try:
        inside = os.path.commonpath([root, full]) == root and full != root
    except ValueError:  # different drives on Windows
        inside = False
    return full if inside else None
