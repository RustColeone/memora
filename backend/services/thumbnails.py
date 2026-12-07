"""Thumbnail generation for uploaded images (Pillow), with on-disk caching.

Card feeds request downscaled images via ``/uploads/<path>?w=<width>``; we cache
the resized JPEG under ``<upload_folder>/.thumbs/<width>/<path>.jpg`` and only
regenerate when the source file is newer.  Non-raster files (PDFs, etc.), path
traversal attempts, or any failure return None so the caller falls back to
serving the original file untouched.
"""
import os

try:
    from PIL import Image, ImageOps
    _pil_available = True
except Exception:  # pragma: no cover - Pillow always present in this project
    _pil_available = False

_RASTER_EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}
THUMB_DIRNAME = ".thumbs"
# The widths the app asks for (MemoLazy.thumbUrl callers: finance 160, panel 200,
# cards 240, library picker 320). Any other width is served the next size up,
# so a caller cannot fill the disk with one cached copy per width.
WIDTHS = (160, 200, 240, 320)


def _safe_width(width):
    try:
        w = int(width)
    except (TypeError, ValueError):
        return None
    if w <= 0:
        return None
    return next((allowed for allowed in WIDTHS if allowed >= w), WIDTHS[-1])


def delete_thumbnails(upload_folder, filename):
    """Remove every cached thumbnail of ``uploads/<filename>`` (all widths)."""
    root = os.path.abspath(os.path.join(upload_folder, THUMB_DIRNAME))
    try:
        widths = os.listdir(root)
    except OSError:
        return
    for width in widths:
        width_root = os.path.join(root, width)
        path = os.path.abspath(os.path.join(width_root, filename + ".jpg"))
        if not path.startswith(width_root + os.sep):
            continue  # traversal guard
        try:
            os.remove(path)
        except OSError:
            continue
        remove_empty_dirs(os.path.dirname(path), stop=root)


def remove_empty_dirs(folder, stop):
    """Remove *folder* and its empty parents, never *stop* or anything above it."""
    stop = os.path.abspath(stop)
    folder = os.path.abspath(folder)
    while folder != stop and folder.startswith(stop + os.sep):
        try:
            os.rmdir(folder)   # fails (and stops) when the folder is not empty
        except OSError:
            return
        folder = os.path.dirname(folder)


def get_or_create_thumbnail(upload_folder, filename, width):
    """Return ``(directory, rel_path)`` for ``send_from_directory`` pointing at a
    cached thumbnail, or None if it can't/shouldn't be thumbnailed."""
    if not _pil_available:
        return None
    w = _safe_width(width)
    if w is None:
        return None
    if os.path.splitext(filename)[1].lower() not in _RASTER_EXT:
        return None

    root = os.path.abspath(upload_folder)
    src_path = os.path.abspath(os.path.join(root, filename))
    if not src_path.startswith(root + os.sep) or not os.path.isfile(src_path):
        return None  # traversal guard / missing source

    cache_root = os.path.join(root, THUMB_DIRNAME, str(w))
    cache_rel = filename + ".jpg"
    cache_path = os.path.join(cache_root, cache_rel)
    try:
        fresh = (os.path.isfile(cache_path)
                 and os.path.getmtime(cache_path) >= os.path.getmtime(src_path))
        if not fresh:
            os.makedirs(os.path.dirname(cache_path), exist_ok=True)
            with Image.open(src_path) as im:
                # JPEG: decode at a reduced scale (1/2…1/8) close to the target
                # instead of the full camera resolution — much faster and smaller.
                if im.format == 'JPEG':
                    im.draft('RGB', (w * 2, w * 2))
                im = ImageOps.exif_transpose(im)  # honour camera orientation
                im = im.convert("RGB")
                im.thumbnail((w, w * 8))  # bound width to w; allow tall images
                im.save(cache_path, "JPEG", quality=82, optimize=True)
        return cache_root, cache_rel
    except Exception:
        return None
