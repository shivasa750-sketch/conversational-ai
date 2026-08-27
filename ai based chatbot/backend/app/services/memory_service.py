import json
import threading
from pathlib import Path
from typing import Dict, List, Optional, Any
from ..models.conversation import Conversation, Message
from ..utils.helpers import generate_id


class MemoryService:
    """Thread-safe in-memory and disk-persisted conversation memory storage."""

    def __init__(self, storage_dir: Optional[Path] = None):
        self._lock = threading.RLock()
        self._conversations: Dict[str, Conversation] = {}
        self.storage_dir = storage_dir
        if self.storage_dir:
            self.storage_dir.mkdir(parents=True, exist_ok=True)
            self._load_from_disk()

    def _load_from_disk(self) -> None:
        """Loads stored conversations from disk if available."""
        if not self.storage_dir:
            return
        data_file = self.storage_dir / "conversations.json"
        if data_file.exists():
            try:
                with open(data_file, "r", encoding="utf-8") as f:
                    raw_data = json.load(f)
                    for item in raw_data:
                        conv = Conversation.from_dict(item)
                        self._conversations[conv.id] = conv
            except Exception as e:
                print(f"[MemoryService] Warning loading from disk: {e}")

    def _save_to_disk(self) -> None:
        """Persists stored conversations to disk."""
        if not self.storage_dir:
            return
        data_file = self.storage_dir / "conversations.json"
        try:
            with open(data_file, "w", encoding="utf-8") as f:
                json_data = [conv.to_dict(include_messages=True) for conv in self._conversations.values()]
                json.dump(json_data, f, indent=2)
        except Exception as e:
            print(f"[MemoryService] Warning saving to disk: {e}")

    def create_conversation(self, title: str = "New Conversation", model: str = "gemini-3.7-flash", conv_id: Optional[str] = None) -> Conversation:
        """Creates and stores a new conversation session."""
        with self._lock:
            cid = conv_id or generate_id("chat-")
            conv = Conversation(id=cid, title=title, model=model)
            self._conversations[cid] = conv
            self._save_to_disk()
            return conv

    def get_conversation(self, conv_id: str) -> Optional[Conversation]:
        """Retrieves a conversation by ID."""
        with self._lock:
            return self._conversations.get(conv_id)

    def get_all_conversations(self) -> List[Conversation]:
        """Returns all conversations sorted by last updated timestamp descending."""
        with self._lock:
            convs = list(self._conversations.values())
            convs.sort(key=lambda c: c.updated_at, reverse=True)
            return convs

    def add_message(self, conv_id: str, message: Message) -> Optional[Conversation]:
        """Adds a message to an existing or newly created conversation."""
        with self._lock:
            conv = self._conversations.get(conv_id)
            if not conv:
                conv = self.create_conversation(title=message.content[:28] or "New Chat", conv_id=conv_id)
            conv.add_message(message)
            self._save_to_disk()
            return conv

    def delete_conversation(self, conv_id: str) -> bool:
        """Deletes a conversation by ID."""
        with self._lock:
            if conv_id in self._conversations:
                del self._conversations[conv_id]
                self._save_to_disk()
                return True
            return False

    def clear_all(self) -> None:
        """Clears all conversations."""
        with self._lock:
            self._conversations.clear()
            self._save_to_disk()
