from pathlib import Path
from flask import Blueprint, request, current_app
from ..services.file_service import FileService
from ..utils.error_handlers import success_response, error_response, APIError

upload_bp = Blueprint("upload_routes", __name__, url_prefix="/api")


@upload_bp.route("/upload", methods=["POST"])
def upload_file():
    """Handles file uploads, performs validation, and extracts preview text."""
    if "file" not in request.files:
        raise APIError("No file provided in multipart 'file' field.", 400)

    file = request.files["file"]
    if not file or not file.filename:
        raise APIError("No selected file.", 400)

    if not FileService.is_allowed_file(file.filename):
        raise APIError(f"File type for '{file.filename}' is not supported.", 400)

    save_dir = Path(current_app.config.get("STORAGE_DIR", "storage")) / "uploads"
    processed = FileService.process_uploaded_file(file, save_dir=save_dir)

    return success_response(processed, "File processed successfully")
