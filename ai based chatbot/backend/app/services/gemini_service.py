import os
import logging
from typing import Dict, List, Any, Generator, Optional
from .nlp_service import NLPService
from ..utils.helpers import estimate_tokens

logger = logging.getLogger(__name__)


class GeminiService:
    """Service wrapping Google Gemini API via the google-genai SDK with graceful fallback."""

    DEFAULT_SYSTEM_INSTRUCTION = (
        "You are Flow AI, a next-generation AI conversational assistant. "
        "You are helpful, precise, creative, and provide clean Markdown formatting with clear headings, "
        "bullet points, bold highlights, and code blocks with syntax tags where appropriate."
    )

    AVAILABLE_MODELS = [
        {"id": "gemini-3.7-flash", "name": "Flow AI Turbo (Gemini 3.7 Flash)", "default": True},
        {"id": "gemini-3.1-pro-preview", "name": "Flow AI Reasoning Ultra (Gemini 3.1 Pro)", "default": False},
        {"id": "gemini-3.5-flash-lite", "name": "Flow AI Fast Light (Gemini 3.5 Flash Lite)", "default": False},
    ]

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key if api_key is not None else os.getenv("GEMINI_API_KEY", "")
        self.client = None
        self._init_client()

    def _init_client(self) -> None:
        """Initializes the Google GenAI client if a valid non-empty API key is provided."""
        if not self.api_key or not self.api_key.strip() or self.api_key.startswith("test-"):
            self.client = None
            return

        try:
            from google import genai
            self.client = genai.Client(api_key=self.api_key.strip())
            logger.info("Google GenAI client initialized successfully.")
        except Exception as e:
            logger.warning(f"Could not initialize Google GenAI client: {e}")
            self.client = None

    def is_configured(self) -> bool:
        """Returns True if the client is initialized with an active API key."""
        return self.client is not None

    def generate_response(
        self,
        prompt: str,
        history: Optional[List[Dict[str, Any]]] = None,
        model: str = "gemini-3.7-flash",
        system_instruction: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Generates a complete response from Gemini or fallback local engine."""
        intent_info = NLPService.detect_intent(prompt)
        system_inst = system_instruction or self.DEFAULT_SYSTEM_INSTRUCTION

        # Attempt Gemini API call if configured
        if self.client:
            try:
                from google.genai import types

                contents = []
                if history:
                    for msg in history[-8:]:
                        role = "user" if msg.get("role") == "user" else "model"
                        text_part = msg.get("content", "")
                        if text_part:
                            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text_part)]))

                contents.append(types.Content(role="user", parts=[types.Part.from_text(text=prompt)]))

                config = types.GenerateContentConfig(
                    system_instruction=system_inst,
                    temperature=0.7,
                )

                response = self.client.models.generate_content(
                    model=model,
                    contents=contents,
                    config=config,
                )

                text = response.text or ""
                return {
                    "text": text,
                    "model_used": model,
                    "provider": "google_gemini",
                    "intent": intent_info,
                    "tokens": estimate_tokens(text),
                }
            except Exception as e:
                logger.error(f"Gemini API error occurred: {e}. Falling back to local NLP engine.")

        # Local NLP Engine Fallback
        fallback_text = NLPService.generate_offline_response(prompt, intent_info, history)
        return {
            "text": fallback_text,
            "model_used": f"{model} (offline-nlp-engine)",
            "provider": "local_nlp",
            "intent": intent_info,
            "tokens": estimate_tokens(fallback_text),
        }

    def generate_stream(
        self,
        prompt: str,
        history: Optional[List[Dict[str, Any]]] = None,
        model: str = "gemini-3.7-flash",
    ) -> Generator[str, None, None]:
        """Streams chunk by chunk responses from Gemini or local generator."""
        if self.client:
            try:
                from google.genai import types

                contents = []
                if history:
                    for msg in history[-8:]:
                        role = "user" if msg.get("role") == "user" else "model"
                        text_part = msg.get("content", "")
                        if text_part:
                            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text_part)]))

                contents.append(types.Content(role="user", parts=[types.Part.from_text(text=prompt)]))

                config = types.GenerateContentConfig(
                    system_instruction=self.DEFAULT_SYSTEM_INSTRUCTION,
                    temperature=0.7,
                )

                stream = self.client.models.generate_content_stream(
                    model=model,
                    contents=contents,
                    config=config,
                )
                for chunk in stream:
                    if chunk.text:
                        yield chunk.text
                return
            except Exception as e:
                logger.error(f"Streaming error from Gemini: {e}")

        # Stream words from local NLP engine
        intent_info = NLPService.detect_intent(prompt)
        text = NLPService.generate_offline_response(prompt, intent_info, history)
        words = text.split(" ")
        for i, word in enumerate(words):
            chunk = word if i == 0 else " " + word
            yield chunk
