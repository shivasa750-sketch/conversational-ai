import os
from pathlib import Path
from flask import Flask, render_template, send_from_directory
from flask_cors import CORS

from .config import config_by_name
from .services.memory_service import MemoryService
from .services.gemini_service import GeminiService
from .utils.error_handlers import register_error_handlers
from .routes.chat_routes import chat_bp
from .routes.conversation_routes import conversation_bp
from .routes.upload_routes import upload_bp
from .routes.settings_routes import settings_bp
from .routes.health_routes import health_bp


def create_app(config_name: str = None) -> Flask:
    """Application factory for Flow AI backend."""
    env = config_name or os.getenv("FLASK_ENV", "development")
    config_class = config_by_name.get(env, config_by_name["default"])

    root_dir = Path(__file__).resolve().parent.parent.parent
    template_folder = root_dir / "templates"
    static_folder = root_dir / "static"

    app = Flask(
        __name__,
        template_folder=str(template_folder),
        static_folder=str(static_folder),
        static_url_path="/static",
    )
    app.config.from_object(config_class)

    # Initialize CORS
    CORS(app, resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}})

    # Initialize Services
    storage_path = Path(app.config.get("STORAGE_DIR", root_dir / "backend" / "storage"))
    app.memory_service = MemoryService(storage_dir=storage_path)
    app.gemini_service = GeminiService(api_key=app.config.get("GEMINI_API_KEY", ""))

    # Register Error Handlers
    register_error_handlers(app)

    # Register Route Blueprints
    app.register_blueprint(chat_bp)
    app.register_blueprint(conversation_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(settings_bp)
    app.register_blueprint(health_bp)

    # Root route - serves index.html template or static file
    @app.route("/")
    def index():
        if (template_folder / "index.html").exists():
            return render_template("index.html")
        elif (root_dir / "frontend" / "index.html").exists():
            return send_from_directory(str(root_dir / "frontend"), "index.html")
        return send_from_directory(str(root_dir), "index.html")

    # Serve assets directly if requested at /assets/<path>
    @app.route("/assets/<path:filename>")
    def serve_assets(filename):
        assets_dir = root_dir / "static" / "assets"
        if not assets_dir.exists():
            assets_dir = root_dir / "frontend" / "assets"
        if not assets_dir.exists():
            assets_dir = root_dir / "assets"
        return send_from_directory(str(assets_dir), filename)

    return app
