import os
from pathlib import Path
from typing import Dict, Any, Optional
from werkzeug.utils import secure_filename


class FileService:
    """Handles file validation, upload processing, and preview text extraction."""

    ALLOWED_TEXT_EXTENSIONS = {"txt", "md", "json", "csv", "py", "js", "html", "css", "yaml", "yml", "xml", "log"}
    ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif", "svg"}
    ALLOWED_DOC_EXTENSIONS = {"pdf", "doc", "docx"}

    @classmethod
    def is_allowed_file(cls, filename: str) -> bool:
        if not filename or "." not in filename:
            return False
        ext = filename.rsplit(".", 1)[1].lower()
        return ext in (cls.ALLOWED_TEXT_EXTENSIONS | cls.ALLOWED_IMAGE_EXTENSIONS | cls.ALLOWED_DOC_EXTENSIONS)

    @classmethod
    def process_uploaded_file(cls, file_storage, save_dir: Optional[Path] = None) -> Dict[str, Any]:
        """Processes an uploaded Werkzeug FileStorage object."""
        original_name = file_storage.filename or "attachment"
        safe_name = secure_filename(original_name) or "attachment"
        ext = safe_name.rsplit(".", 1)[1].lower() if "." in safe_name else "txt"

        file_bytes = file_storage.read()
        file_size = len(file_bytes)

        preview_text = ""
        is_text = ext in cls.ALLOWED_TEXT_EXTENSIONS
        is_image = ext in cls.ALLOWED_IMAGE_EXTENSIONS

        if is_text:
            try:
                preview_text = file_bytes.decode("utf-8", errors="ignore")[:4000]
            except Exception:
                preview_text = "[Could not decode text preview]"

        saved_path = None
        if save_dir:
            save_dir.mkdir(parents=True, exist_ok=True)
            target_path = save_dir / safe_name
            with open(target_path, "wb") as f:
                f.write(file_bytes)
            saved_path = str(target_path)

        return {
            "original_name": original_name,
            "filename": safe_name,
            "extension": ext,
            "size_bytes": file_size,
            "is_image": is_image,
            "is_text": is_text,
            "preview_text": preview_text,
            "saved_path": saved_path,
        }
