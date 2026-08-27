import json


def test_conversation_lifecycle(client):
    """Test full CRUD lifecycle of conversations."""
    # 1. Create a new conversation
    create_res = client.post("/api/conversations", json={"title": "Test Roadmap Planning"})
    assert create_res.status_code == 201
    create_data = create_res.get_json()["data"]
    conv_id = create_data["id"]
    assert conv_id.startswith("chat-")
    assert create_data["title"] == "Test Roadmap Planning"

    # 2. List conversations
    list_res = client.get("/api/conversations")
    assert list_res.status_code == 200
    list_data = list_res.get_json()["data"]
    assert any(c["id"] == conv_id for c in list_data)

    # 3. Get single conversation
    get_res = client.get(f"/api/conversations/{conv_id}")
    assert get_res.status_code == 200
    get_data = get_res.get_json()["data"]
    assert get_data["id"] == conv_id

    # 4. Add message via chat endpoint
    chat_res = client.post("/api/chat", json={
        "conversation_id": conv_id,
        "message": "Brainstorm 3 features for conversational AI",
    })
    assert chat_res.status_code == 200

    # Verify conversation now has messages
    get_after_chat = client.get(f"/api/conversations/{conv_id}")
    assert len(get_after_chat.get_json()["data"]["messages"]) == 2  # user + assistant

    # 5. Delete specific conversation
    del_res = client.delete(f"/api/conversations/{conv_id}")
    assert del_res.status_code == 200

    # 6. Verify 404 on deleted conversation
    get_deleted = client.get(f"/api/conversations/{conv_id}")
    assert get_deleted.status_code == 404

    # 7. Test clear all
    client.post("/api/conversations", json={"title": "Temp Chat 1"})
    client.post("/api/conversations", json={"title": "Temp Chat 2"})
    clear_res = client.delete("/api/conversations")
    assert clear_res.status_code == 200
    assert len(client.get("/api/conversations").get_json()["data"]) == 0
