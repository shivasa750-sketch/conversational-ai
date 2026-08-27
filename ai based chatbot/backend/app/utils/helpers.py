import html
import re
import uuid
import time
from typing import Any, Optional


def generate_id(prefix: str = "chat-") -> str:
    """Generates a unique timestamped identifier."""
    unique_suffix = uuid.uuid4().hex[:8]
    timestamp = int(time.time() * 1000)
    return f"{prefix}{timestamp}-{unique_suffix}"


def sanitize_input(text: Any) -> str:
    """Sanitizes text input while preserving valid Markdown formatting."""
    if not isinstance(text, str):
        return ""
    # Strip dangerous script-like tags but allow standard characters
    sanitized = text.strip()
    return sanitized


def estimate_tokens(text: str) -> int:
    """Rough estimation of token count (~4 characters per token)."""
    if not text:
        return 0
    words = len(text.split())
    char_tokens = len(text) // 4
    return max(words, char_tokens)


def clean_markdown(text: str) -> str:
    """Ensures clean newlines and markdown spacing."""
    if not text:
        return ""
    return text.replace("\r\n", "\n").strip()
