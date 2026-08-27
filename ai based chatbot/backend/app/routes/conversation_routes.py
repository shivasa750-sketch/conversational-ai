from flask import Blueprint, request, current_app
from ..utils.error_handlers import success_response, error_response, APIError
from ..utils.helpers import sanitize_input

conversation_bp = Blueprint("conversation_routes", __name__, url_prefix="/api/conversations")


@conversation_bp.route("", methods=["GET"])
def list_conversations():
    """Returns all conversations summary list."""
    memory_service = current_app.memory_service
    convs = memory_service.get_all_conversations()
    data = [c.to_dict(include_messages=False) for c in convs]
    return success_response(data)


@conversation_bp.route("", methods=["POST"])
def create_conversation():
    """Creates a new conversation."""
    data = request.get_json(silent=True) or {}
    title = sanitize_input(data.get("title", "New Conversation"))
    model = data.get("model", current_app.config.get("DEFAULT_MODEL", "gemini-3.7-flash"))

    memory_service = current_app.memory_service
    conv = memory_service.create_conversation(title=title, model=model)
    return success_response(conv.to_dict(include_messages=True), "Conversation created successfully", 201)


@conversation_bp.route("/<conv_id>", methods=["GET"])
def get_conversation(conv_id: str):
    """Retrieves a single conversation with its message history."""
    memory_service = current_app.memory_service
    conv = memory_service.get_conversation(conv_id)
    if not conv:
        raise APIError(f"Conversation with ID '{conv_id}' not found.", 404)
    return success_response(conv.to_dict(include_messages=True))


@conversation_bp.route("/<conv_id>", methods=["DELETE"])
def delete_conversation(conv_id: str):
    """Deletes a conversation by ID."""
    memory_service = current_app.memory_service
    deleted = memory_service.delete_conversation(conv_id)
    if not deleted:
        raise APIError(f"Conversation with ID '{conv_id}' not found.", 404)
    return success_response({"id": conv_id}, "Conversation deleted successfully")


@conversation_bp.route("", methods=["DELETE"])
def clear_all_conversations():
    """Clears all conversations."""
    memory_service = current_app.memory_service
    memory_service.clear_all()
    return success_response({}, "All conversations cleared successfully")
