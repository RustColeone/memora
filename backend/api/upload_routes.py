import mimetypes

from flask import Blueprint, jsonify, make_response, request, send_from_directory

from services.thumbnails import get_or_create_thumbnail

UPLOAD_COOKIE = 'memo_upload_token'
# Uploaded files are never rewritten in place (a new upload gets a new name;
# a restore writes the same bytes back), so the browser may keep them a day
# without asking again; ETag/Last-Modified still answer a re-check. 'private':
# they sit behind the sync password, so no shared cache may keep them.
UPLOAD_MAX_AGE = 86400


def _shows_inline(filename):
    """Raster images, PDFs, audio and video open in the page; nothing else may
    (an uploaded .html or .svg opened from the server's own address could run
    script there)."""
    kind = mimetypes.guess_type(filename)[0] or ''
    if kind.startswith('image/'):
        return 'svg' not in kind and 'xml' not in kind
    return kind == 'application/pdf' or kind.startswith(('audio/', 'video/'))


def protect_upload_response(response, filename):
    """Headers for a file someone uploaded: the browser must not guess another
    type, and anything that is not an image, PDF, audio or video downloads in a
    sandbox instead of opening as a page. <img>, fetch() and the app's
    readers are unaffected (they do not navigate to the file)."""
    response.headers['X-Content-Type-Options'] = 'nosniff'
    if not _shows_inline(filename):
        response.headers['Content-Disposition'] = 'attachment'
        response.headers['Content-Security-Policy'] = 'sandbox'
    return response


def cacheable(response):
    response.headers['Cache-Control'] = 'private, max-age=%d' % UPLOAD_MAX_AGE
    return response


def files_authorized(ctx):
    # /uploads and /mods are not under /api, so the global gate doesn't cover them. <img>
    # tags can't send the auth header, so accept any of: the header (fetch /
    # Capacitor), a signed cookie, or a ?t= token (set up by the client once
    # it has the password). Open when no password is configured.
    auth = getattr(ctx, 'sync_auth', None)
    if not (auth and auth.required):
        return True
    limiter = getattr(ctx, 'attempts', None)
    if limiter and limiter.retry_after(request.remote_addr):
        return False
    provided = request.headers.get('X-Sync-Password', '')
    if auth.check(provided):
        return True
    if provided and limiter:   # a wrong password counts toward the same limit as /api
        limiter.fail(request.remote_addr)
    token = request.cookies.get(UPLOAD_COOKIE) or request.args.get('t') or ''
    return auth.verify_upload_token(token)


def create_upload_blueprint(ctx, app):
    blueprint = Blueprint('upload_api', __name__)

    def _uploads_authorized():
        return files_authorized(ctx)

    @blueprint.route('/api/uploads/session', methods=['GET', 'POST'])
    def uploads_session():
        # Reached only after the global gate validated the header (it's /api/*),
        # so the caller is authenticated — hand back a short-lived image cookie.
        auth = getattr(ctx, 'sync_auth', None)
        if not (auth and auth.required):
            return jsonify({'authRequired': False})
        resp = make_response(jsonify({'ok': True}))
        resp.set_cookie(UPLOAD_COOKIE, auth.make_upload_token(),
                        max_age=86400, samesite='Lax', secure=request.is_secure, path='/')
        return resp

    @blueprint.route('/api/upload', methods=['POST'])
    def upload_file():
        result, status = ctx.upload_service.handle_upload_request(request, ctx.use_server_backend)
        return jsonify(result), status

    @blueprint.route('/uploads/<path:filename>')
    def serve_file(filename):
        if not _uploads_authorized():
            return jsonify({'error': 'auth_required'}), 401
        # Card feeds request a downscaled thumbnail via ?w=<width>; full-res is
        # served for the lightbox/detail. Falls back to the original on miss.
        width = request.args.get('w')
        if width:
            thumb = get_or_create_thumbnail(app.config['UPLOAD_FOLDER'], filename, width)
            if thumb:
                directory, rel = thumb
                return cacheable(protect_upload_response(send_from_directory(directory, rel, max_age=UPLOAD_MAX_AGE), rel))
        return cacheable(protect_upload_response(send_from_directory(app.config['UPLOAD_FOLDER'], filename, max_age=UPLOAD_MAX_AGE), filename))

    return blueprint
