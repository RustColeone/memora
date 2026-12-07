import json
import os

from flask import Blueprint, Response, render_template, send_from_directory


def create_frontend_blueprint(ctx):
    blueprint = Blueprint('frontend_pages', __name__)
    src_dir = getattr(ctx, 'src_dir', None) or os.path.join(ctx.base_dir, 'src')

    # The served pages only change with a new install, so /sw.js is built once.
    # A developer running with MEMO_DEBUG=true edits src/ live: rebuild each time.
    debug = os.environ.get('MEMO_DEBUG', 'false').lower() == 'true'
    cached = {}

    def _build_service_worker():
        # One walk of src/static gives both the precache list and the version.
        # Precache: pages + every js/css/icon + boot-critical sql-wasm (mirrors
        # build_tools/build.js swPrecacheList). Version: the newest source mtime,
        # so editing a JS/CSS file invalidates the cache while an unchanged tree
        # keeps serving cache-first. The static www/ build stamps its own build
        # id instead (build_tools/build.js).
        urls = ['/index.html', '/finance.html', '/planner.html', '/manifest.webmanifest']
        latest = 0.0
        for sub in ('js', 'css', 'icons'):
            for root, _dirs, files in os.walk(os.path.join(src_dir, 'static', sub)):
                for f in files:
                    path = os.path.join(root, f)
                    urls.append('/' + os.path.relpath(path, src_dir).replace(os.sep, '/'))
                    try:
                        latest = max(latest, os.path.getmtime(path))
                    except OSError:
                        pass
        for v in ('sql-wasm.js', 'sql-wasm.wasm'):
            if os.path.exists(os.path.join(src_dir, 'static', 'vendor', v)):
                urls.append('/static/vendor/' + v)
        sw_path = os.path.join(src_dir, 'sw.js')
        try:
            latest = max(latest, os.path.getmtime(sw_path))
        except OSError:
            pass
        with open(sw_path, encoding='utf-8') as f:
            body = f.read()
        body = body.replace('{{BUILD_VERSION}}', str(int(latest)))
        return body.replace('{{PRECACHE_LIST}}', ','.join(json.dumps(u) for u in urls))

    @blueprint.route('/sw.js')
    def service_worker():
        if debug or 'body' not in cached:
            cached['body'] = _build_service_worker()
        resp = Response(cached['body'], mimetype='text/javascript')
        resp.headers['Cache-Control'] = 'no-cache'
        resp.headers['Service-Worker-Allowed'] = '/'
        return resp

    @blueprint.route('/manifest.webmanifest')
    def web_manifest():
        return send_from_directory(src_dir, 'manifest.webmanifest', mimetype='application/manifest+json')

    @blueprint.route('/')
    def serve_index():
        return render_template(ctx.frontend_service.index_template())

    @blueprint.route('/index.html')
    def serve_index_html():
        return render_template(ctx.frontend_service.index_template())

    @blueprint.route('/finance')
    def serve_finance():
        return render_template(ctx.frontend_service.finance_template())

    @blueprint.route('/finance.html')
    def serve_finance_html():
        return render_template(ctx.frontend_service.finance_template())

    @blueprint.route('/planner')
    def serve_planner():
        return render_template(ctx.frontend_service.planner_template())

    @blueprint.route('/planner.html')
    def serve_planner_html():
        return render_template(ctx.frontend_service.planner_template())

    return blueprint
