from app.services.nlp_service import NLPService


def test_intent_detection_categories():
    """Test intent classification for various query types."""
    cases = [
        ("Draft a professional email to our marketing partners", "creative_writing"),
        ("Analyze monthly user growth metrics and chart insights", "data_analysis"),
        ("Brainstorm new ideas and concepts for our campaign", "brainstorming"),
        ("Write a python function to parse JSON data", "code_generation"),
        ("How to learn UI UX design principles and steps", "skill_learning"),
        ("Hello Flow AI, good morning!", "greeting"),
    ]

    for text, expected_intent in cases:
        result = NLPService.detect_intent(text)
        assert result["primary_intent"] == expected_intent, f"Failed for '{text}': got {result['primary_intent']}"
        assert result["confidence"] > 0.5


def test_sentiment_analysis():
    """Test sentiment classification heuristic."""
    assert NLPService.analyze_sentiment("This is awesome, amazing and super helpful!") == "positive"
    assert NLPService.analyze_sentiment("This is terrible, broken and has an error bug") == "critical"
    assert NLPService.analyze_sentiment("How do I configure the environment settings?") == "inquisitive"
