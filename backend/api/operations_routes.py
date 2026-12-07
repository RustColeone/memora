from flask import Blueprint, jsonify, request


def create_operations_blueprint(ctx):
    blueprint = Blueprint('operations_api', __name__)

    @blueprint.route('/api/operations/push', methods=['POST'])
    def push_operations():
        if not ctx.use_server_backend:
            return jsonify({'success': False, 'message': 'Server backend disabled'}), 400

        variant = ctx.resolve_variant(request)
        payload = request.get_json(force=True, silent=True) or {}
        result, status = ctx.operations_service.handle_push_operations(
            payload,
            variant,
            ctx.apply_operation_to_memos,
        )
        return jsonify(result), status

    @blueprint.route('/api/operations/pull', methods=['GET'])
    def pull_operations():
        if not ctx.use_server_backend:
            return jsonify({'needsFullSync': False, 'operations': []}), 400

        variant = ctx.resolve_variant(request)
        try:
            since_op_id = int(request.args.get('sinceOpId', 0))
            limit = int(request.args['limit']) if request.args.get('limit') else None
            snapshot_offset = max(0, int(request.args.get('snapshotOffset', 0)))
            snapshot_id = int(request.args['snapshotId']) if request.args.get('snapshotId') else None
        except ValueError:
            return jsonify({'needsFullSync': False, 'operations': [],
                            'message': 'sinceOpId, limit, snapshotOffset and snapshotId must be whole numbers'}), 400
        result, status = ctx.operations_service.handle_pull_operations(
            since_op_id, variant, limit=limit, snapshot_offset=snapshot_offset, snapshot_id=snapshot_id)
        return jsonify(result), status

    @blueprint.route('/api/operations/compact', methods=['POST'])
    def compact_operations():
        if not ctx.use_server_backend:
            return jsonify({'success': False}), 400

        variant = ctx.resolve_variant(request)
        payload = request.get_json(silent=True) or {}
        result, status = ctx.operations_service.handle_compact_operations(payload, variant)
        return jsonify(result), status

    return blueprint
