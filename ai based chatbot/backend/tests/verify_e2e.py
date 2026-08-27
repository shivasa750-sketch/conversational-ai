import sys
import requests

BASE_URL = "http://127.0.0.1:5000"

def run_integration_tests():
    print("[*] Starting Full End-to-End API and Asset Verification...")

    # 1. Root index.html check
    r_index = requests.get(f"{BASE_URL}/")
    assert r_index.status_code == 200, f"Index failed: {r_index.status_code}"
    assert "Flow AI" in r_index.text, "Flow AI title missing from index"
    assert "chat-textarea" in r_index.text, "Textarea missing"
    assert "quick-cards-grid" in r_index.text, "Quick cards missing"
    print("[+] 1. Root index.html rendering: PASSED")

    # 2. Static CSS & JS Assets
    for asset in ["/static/css/style.css", "/static/js/app.js", "/static/js/api.js", "/static/js/chat.js", "/static/js/ui.js", "/static/assets/sarah.jpg"]:
        r_asset = requests.get(f"{BASE_URL}{asset}")
        assert r_asset.status_code == 200, f"Asset {asset} failed with {r_asset.status_code}"
    print("[+] 2. Static CSS, JS, and image asset delivery: PASSED")

    # 3. Health check endpoint
    r_health = requests.get(f"{BASE_URL}/api/health")
    assert r_health.status_code == 200
    health_data = r_health.json()["data"]
    assert health_data["status"] == "healthy"
    print(f"[+] 3. API Health Check: PASSED (Gemini Connected: {health_data.get('gemini_api_connected')})")

    # 4. Settings endpoint
    r_settings = requests.get(f"{BASE_URL}/api/settings")
    assert r_settings.status_code == 200
    settings_data = r_settings.json()["data"]
    assert len(settings_data["models"]) >= 3
    print("[+] 4. Settings & Available Models API: PASSED")

    # 5. Conversation lifecycle
    # Create conversation
    r_create = requests.post(f"{BASE_URL}/api/conversations", json={"title": "Q3 Growth Analysis"})
    assert r_create.status_code == 201
    conv_id = r_create.json()["data"]["id"]
    print(f"[+] 5. Conversation Created (ID: {conv_id}): PASSED")

    # Send Chat Message
    r_chat = requests.post(f"{BASE_URL}/api/chat", json={
        "conversation_id": conv_id,
        "message": "Analyze our user retention metrics for SaaS product",
        "author_name": "Sarah Johnson"
    })
    assert r_chat.status_code == 200
    chat_json = r_chat.json()
    assert chat_json["success"] is True
    ai_content = chat_json["data"]["ai_message"]["content"]
    assert len(ai_content) > 0
    print("[+] 6. Chat Message Generation & Context Persistence: PASSED")

    # Verify conversation history
    r_get_conv = requests.get(f"{BASE_URL}/api/conversations/{conv_id}")
    assert r_get_conv.status_code == 200
    messages = r_get_conv.json()["data"]["messages"]
    assert len(messages) == 2
    assert messages[0]["role"] == "user"
    assert messages[1]["role"] == "assistant"
    print("[+] 7. Conversation History Retrieval: PASSED")

    # 6. Intent Analysis Endpoint
    r_intent = requests.post(f"{BASE_URL}/api/analyze-intent", json={"text": "How do I write a Python function to parse JSON?"})
    assert r_intent.status_code == 200
    intent_data = r_intent.json()["data"]
    assert intent_data["primary_intent"] in ("code_generation", "creative_writing")
    print(f"[+] 8. NLP Intent Analysis (Detected: {intent_data['primary_intent']}): PASSED")

    # 7. File Upload Endpoint
    files = {"file": ("report_summary.txt", b"Q3 SaaS Performance: 45% active user increase.")}
    r_upload = requests.post(f"{BASE_URL}/api/upload", files=files)
    assert r_upload.status_code == 200
    upload_data = r_upload.json()["data"]
    assert upload_data["filename"] == "report_summary.txt"
    assert "Q3 SaaS Performance" in upload_data["preview_text"]
    print("[+] 9. File Upload & Text Extraction: PASSED")

    # 8. Delete conversation
    r_del = requests.delete(f"{BASE_URL}/api/conversations/{conv_id}")
    assert r_del.status_code == 200
    r_get_del = requests.get(f"{BASE_URL}/api/conversations/{conv_id}")
    assert r_get_del.status_code == 404
    print("[+] 10. Conversation Cleanup & Memory Release: PASSED")

    print("=" * 60)
    print("[SUCCESS] All 10 Integration Verification Checks Passed 100%!")
    print("=" * 60)

if __name__ == "__main__":
    run_integration_tests()
