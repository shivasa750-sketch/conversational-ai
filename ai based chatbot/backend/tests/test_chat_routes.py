import json


def test_health_check(client):
    """Test the /api/health endpoint."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert data["data"]["status"] == "healthy"
    assert "version" in data["data"]


def test_chat_message_success(client):
    """Test sending a valid chat message."""
    payload = {
        "message": "Draft a marketing email for Flow AI launch",
        "author_name": "Test User",
    }
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert "conversation_id" in data["data"]
    assert "ai_message" in data["data"]
    assert len(data["data"]["ai_message"]["content"]) > 0
    assert data["data"]["intent"]["primary_intent"] in ("creative_writing", "general_inquiry")


def test_chat_message_empty_payload(client):
    """Test sending an empty payload returns 400 Bad Request."""
    response = client.post("/api/chat", json={})
    assert response.status_code == 400
    data = response.get_json()
    assert data["success"] is False
    assert "error" in data


def test_analyze_intent_endpoint(client):
    """Test the intent analysis endpoint."""
    payload = {"text": "Can you analyze these sales data metrics and chart insights?"}
    response = client.post("/api/analyze-intent", json=payload)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert data["data"]["primary_intent"] == "data_analysis"
    assert data["data"]["confidence"] >= 0.6


def test_settings_endpoint(client):
    """Test retrieving application settings."""
    response = client.get("/api/settings")
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert len(data["data"]["models"]) >= 3
