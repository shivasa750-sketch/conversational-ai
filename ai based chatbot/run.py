import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Ensure backend directory and environment variables are loaded
base_dir = Path(__file__).resolve().parent
backend_dir = base_dir / "backend"
sys.path.insert(0, str(backend_dir))

# Load .env from backend if exists
env_file = backend_dir / ".env"
if env_file.exists():
    load_dotenv(env_file)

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
