# Flow AI - Intelligent Conversational Workspace

> A next-generation, full-stack AI chatbot application featuring modular Flask backend architecture, official Google Gemini API integration, intelligent local NLP intent classification, thread-safe conversation memory, and a modern glassmorphic responsive UI.

---

## 🌟 Key Features

- ⚡ **Google Gemini 2.5 Multi-Model Support**: Integrated with the official Google GenAI SDK (`google-genai`), supporting `gemini-2.5-flash`, `gemini-2.5-pro`, and `gemini-2.0-flash-lite`.
- 🧠 **Smart Hybrid Fallback & NLP Engine**: Seamlessly transitions to a local NLP rule engine when offline or when no API key is set, providing intent detection, keyword extraction, sentiment analysis, and token estimation.
- 💾 **Persistent Conversation Memory**: Thread-safe session management with full CRUD capabilities (new chats, switching history, deletion, clear all).
- 🎙️ **Voice Speech-to-Text**: Web Speech API speech transcription directly into the message input.
- 📎 **Multi-Format File Attachment Parsing**: Support for images, text documents, code files, and documents with instant preview chips.
- 🎨 **Modern Glassmorphic UI**: Light and Dark theme switcher, responsive mobile drawer, smooth markdown streaming, and code snippet copy buttons.

---

## 🏗️ Architecture & Project Structure

```
d:/ai based chatbot/
├── backend/
│   ├── app/
│   │   ├── __init__.py                # Flask Application Factory (create_app)
│   │   ├── config.py                  # Multi-environment configuration
│   │   ├── routes/
│   │   │   ├── __init__.py            # Blueprint registry
│   │   │   ├── chat_routes.py         # /api/chat, /api/chat/stream, /api/analyze-intent
│   │   │   ├── conversation_routes.py # /api/conversations CRUD
│   │   │   ├── upload_routes.py       # /api/upload
│   │   │   ├── settings_routes.py     # /api/settings
│   │   │   └── health_routes.py       # /api/health
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── gemini_service.py      # Google GenAI SDK integration
│   │   │   ├── nlp_service.py         # Intent detection, sentiment, fallback response
│   │   │   ├── memory_service.py      # Conversation session management
│   │   │   └── file_service.py        # File validation & preview extraction
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── conversation.py        # Message & Conversation dataclasses
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── error_handlers.py      # Standardized JSON error handlers
│   │       └── helpers.py             # Sanitization, token counter, ID generator
│   ├── tests/
│   │   ├── conftest.py                # Pytest fixtures
│   │   ├── test_chat_routes.py
│   │   ├── test_conversation_routes.py
│   │   ├── test_nlp_service.py
│   │   └── test_gemini_service.py
│   ├── .env                           # Environment configuration
│   ├── .env.example                   # Environment template
│   ├── requirements.txt               # Backend dependencies
│   └── run.py                         # Server launcher
├── frontend/
│   ├── index.html                     # Semantic HTML structure
│   ├── css/
│   │   └── style.css                  # Custom design system tokens
│   ├── js/
│   │   ├── api.js                     # REST & SSE communication client
│   │   ├── chat.js                    # Chat stream renderer & markdown parser
│   │   ├── ui.js                      # Theme, sidebar, voice, toast manager
│   │   └── app.js                     # Main application orchestrator
│   └── assets/
│       └── sarah.jpg                  # User avatar
├── static/                            # Flask static files folder
├── templates/                         # Flask templates folder
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Installation

```bash
# Navigate to project root
cd "d:/ai based chatbot"

# Install backend dependencies
pip install -r backend/requirements.txt
```

### 2. Configuration (`.env`)

Edit `backend/.env` to configure your settings or add your Google Gemini API key:

```env
FLASK_ENV=development
PORT=5000
HOST=127.0.0.1
GEMINI_API_KEY=your_gemini_api_key_here
DEFAULT_MODEL=gemini-2.5-flash
```

*(If `GEMINI_API_KEY` is left blank, the app will run with the built-in smart local NLP engine).*

### 3. Run the Application

```bash
python backend/run.py
```

Visit **http://127.0.0.1:5000** in your browser.

---

## 🧪 Running Automated Tests

Run the full pytest test suite:

```bash
pytest backend/tests/ -v
```

---

## 📡 REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & system diagnostics |
| `POST` | `/api/chat` | Send a chat message with context |
| `GET` | `/api/chat/stream` | Real-time SSE streaming response |
| `POST` | `/api/analyze-intent` | NLP intent & sentiment analysis |
| `GET` | `/api/conversations` | List conversation summaries |
| `GET` | `/api/conversations/<id>` | Fetch conversation message history |
| `POST` | `/api/conversations` | Create a new conversation session |
| `DELETE` | `/api/conversations/<id>` | Delete a single conversation |
| `DELETE` | `/api/conversations` | Clear all past conversations |
| `POST` | `/api/upload` | Upload & extract preview from file |
| `GET` | `/api/settings` | Get system settings & AI models |
| `POST` | `/api/settings` | Save active settings |
