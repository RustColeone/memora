import logging

from flask import Blueprint, jsonify, request

from services import ai_step

_log = logging.getLogger('chat_routes')


def create_chat_blueprint(ctx):
    blueprint = Blueprint('chat_api', __name__)

    # /api/chat/agent (an agent that changed entries with no tap, behind only
    # the shared sync password) is now the Agent API: /api/agent/v1/*, with
    # per-agent tokens, and changes that arrive as cards (api/agent_routes.py).
    # Kept as a pointer for app versions and scripts made before the move.
    @blueprint.route('/api/chat/agent', methods=['POST'])
    def chat_agent_moved():
        return jsonify({'message': 'This endpoint moved to the Agent API: POST /api/agent/v1/chat with an agent token.'}), 410

    @blueprint.route('/api/ai/step', methods=['POST'])
    def ai_tool_step():
        """One step for an AI contact that uses the server's AI (services/ai_step.py)."""
        if not ctx.use_server_backend:
            return jsonify({'message': 'Server backend is disabled.'}), 400
        payload = request.get_json(force=True, silent=True) or {}
        try:
            return jsonify(ai_step.step(ctx, payload)), 200
        except ValueError as exc:
            return jsonify({'message': str(exc)}), 400
        except Exception as exc:  # never a bare 500 for a provider failure
            _log.warning('ai step failed: %s', exc)
            return jsonify({'message': f'The server AI failed: {type(exc).__name__}: {exc}'}), 502

    return blueprint
