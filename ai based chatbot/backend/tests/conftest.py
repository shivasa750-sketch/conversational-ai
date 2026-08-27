import pytest
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app import create_app


@pytest.fixture
def app():
    """Creates a Flask test application fixture."""
    app = create_app("testing")
    return app


@pytest.fixture
def client(app):
    """Flask test client fixture."""
    return app.test_client()


@pytest.fixture
def runner(app):
    """Flask CLI runner fixture."""
    return app.test_cli_runner()
