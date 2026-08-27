from typing import Any, Dict, Optional
from flask import Flask, jsonify, make_response


class APIError(Exception):
    """Custom API exception for structured errors."""
    def __init__(self, message: str, status_code: int = 400, payload: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.payload = payload or {}


def success_response(data: Any = None, message: str = "Success", status_code: int = 200):
    """Returns standardized success JSON payload."""
    payload = {
        "success": True,
        "message": message,
        "data": data,
    }
    return make_response(jsonify(payload), status_code)


def error_response(message: str, status_code: int = 400, details: Optional[Any] = None):
    """Returns standardized error JSON payload."""
    payload = {
        "success": False,
        "error": {
            "code": status_code,
            "message": message,
            "details": details,
        }
    }
    return make_response(jsonify(payload), status_code)


def register_error_handlers(app: Flask):
    """Registers global error handlers on the Flask app."""

    @app.errorhandler(APIError)
    def handle_api_error(err: APIError):
        return error_response(err.message, err.status_code, err.payload)

    @app.errorhandler(400)
    def bad_request(err):
        return error_response("Bad request: " + str(err.description if hasattr(err, "description") else err), 400)

    @app.errorhandler(404)
    def not_found(err):
        return error_response("The requested resource was not found.", 404)

    @app.errorhandler(405)
    def method_not_allowed(err):
        return error_response("Method not allowed on this endpoint.", 405)

    @app.errorhandler(413)
    def file_too_large(err):
        return error_response("Uploaded file exceeds the maximum allowed size (16MB).", 413)

    @app.errorhandler(500)
    def internal_server_error(err):
        return error_response("An unexpected internal server error occurred.", 500)
