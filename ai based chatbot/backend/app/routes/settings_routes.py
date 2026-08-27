from flask import Blueprint, request, current_app
from ..utils.error_handlers import success_response

settings_bp = Blueprint("settings_routes", __name__, url_prefix="/api/settings")


@settings_bp.route("", methods=["GET"])
def get_settings():
    """Returns available models, default model, and system configuration."""
    gemini_service = current_app.gemini_service
    models = gemini_service.AVAILABLE_MODELS
    default_model = current_app.config.get("DEFAULT_MODEL", "gemini-3.7-flash")
    is_gemini_active = gemini_service.is_configured()

    return success_response({
        "models": models,
        "default_model": default_model,
        "gemini_api_configured": is_gemini_active,
        "stream_enabled": True,
        "sound_enabled": True,
        "max_upload_size_mb": current_app.config.get("MAX_CONTENT_LENGTH", 16777216) / (1024 * 1024),
    })


@settings_bp.route("", methods=["POST"])
def update_settings():
    """Updates user session settings."""
    data = request.get_json(silent=True) or {}
    return success_response(data, "Settings updated successfully")
