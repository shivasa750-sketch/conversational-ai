import time
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional


@dataclass
class Message:
    """Represents a single message in a conversation."""
    id: str
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: float = field(default_factory=time.time)
    author_name: str = "User"
    attachments: List[Dict[str, Any]] = field(default_factory=list)
    intent: Optional[str] = None
    tokens: int = 0
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "role": self.role,
            "content": self.content,
            "timestamp": self.timestamp,
            "author_name": self.author_name,
            "attachments": self.attachments,
            "intent": self.intent,
            "tokens": self.tokens,
            "metadata": self.metadata,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Message":
        return cls(
            id=data.get("id", f"msg-{int(time.time() * 1000)}"),
            role=data.get("role", "user"),
            content=data.get("content", ""),
            timestamp=data.get("timestamp", time.time()),
            author_name=data.get("author_name", "User" if data.get("role") == "user" else "Flow AI"),
            attachments=data.get("attachments", []),
            intent=data.get("intent"),
            tokens=data.get("tokens", 0),
            metadata=data.get("metadata", {}),
        )


@dataclass
class Conversation:
    """Represents an entire conversation thread."""
    id: str
    title: str
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    messages: List[Message] = field(default_factory=list)
    model: str = "gemini-3.7-flash"
    settings: Dict[str, Any] = field(default_factory=dict)

    def add_message(self, message: Message) -> None:
        self.messages.append(message)
        self.updated_at = time.time()
        # Auto-update title if it was a default placeholder
        if self.title.startswith("New Chat") or self.title == "New Conversation":
            first_user_msg = next((m for m in self.messages if m.role == "user"), None)
            if first_user_msg and first_user_msg.content:
                clean_title = first_user_msg.content.strip().split("\n")[0]
                self.title = (clean_title[:32] + "...") if len(clean_title) > 32 else clean_title

    def to_dict(self, include_messages: bool = True) -> Dict[str, Any]:
        data = {
            "id": self.id,
            "title": self.title,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "message_count": len(self.messages),
            "model": self.model,
            "settings": self.settings,
        }
        if include_messages:
            data["messages"] = [m.to_dict() for m in self.messages]
        return data

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Conversation":
        messages_data = data.get("messages", [])
        messages = [Message.from_dict(m) for m in messages_data]
        return cls(
            id=data.get("id", f"chat-{int(time.time() * 1000)}"),
            title=data.get("title", "New Conversation"),
            created_at=data.get("created_at", time.time()),
            updated_at=data.get("updated_at", time.time()),
            messages=messages,
            model=data.get("model", "gemini-3.7-flash"),
            settings=data.get("settings", {}),
        )
