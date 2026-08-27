import time
from flask import Blueprint, current_app
from ..utils.error_handlers import success_response

health_bp = Blueprint("health_routes", __name__, url_prefix="/api/health")


@health_bp.route("", methods=["GET"])
def check_health():
    """Returns application health status and backend runtime diagnostics."""
    gemini_service = current_app.gemini_service
    memory_service = current_app.memory_service

    return success_response({
        "status": "healthy",
        "service": "Flow AI Backend API",
        "version": "2.0.0",
        "gemini_api_connected": gemini_service.is_configured(),
        "active_conversations_count": len(memory_service.get_all_conversations()),
        "timestamp": time.time(),
    }, "API is operating normally")
