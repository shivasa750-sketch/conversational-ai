from app.services.gemini_service import GeminiService


def test_gemini_service_fallback_mode():
    """Test that GeminiService falls back to local NLP engine gracefully without error."""
    service = GeminiService(api_key="")
    assert not service.is_configured()

    response = service.generate_response("Draft a social post about artificial intelligence")
    assert response["provider"] == "local_nlp"
    assert len(response["text"]) > 20
    assert response["tokens"] > 0


def test_gemini_service_streaming_fallback():
    """Test streaming generator in fallback mode."""
    service = GeminiService(api_key="")
    chunks = list(service.generate_stream("Brainstorm creative startup names"))
    assert len(chunks) > 5
    combined = "".join(chunks)
    assert "Startup" in combined or "creative" in combined or len(combined) > 20
