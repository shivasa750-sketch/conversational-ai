import os
from app import create_app

app = create_app(os.getenv("FLASK_ENV", "development"))

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    host = os.getenv("HOST", "127.0.0.1")
    debug = os.getenv("FLASK_DEBUG", "True").lower() in ("true", "1", "t")

    print("=" * 60)
    print(f"[*] Flow AI Server starting on http://{host}:{port}")
    print(f"[*] API Health Endpoint: http://{host}:{port}/api/health")
    print(f"[*] Chat API Endpoint:   http://{host}:{port}/api/chat")
    print(f"[*] Gemini Configured:   {app.gemini_service.is_configured()}")
    print("=" * 60)

    app.run(host=host, port=port, debug=debug)
