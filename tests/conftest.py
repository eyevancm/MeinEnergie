import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def tmp_db(tmp_path, monkeypatch):
    """Patches DB_PATH to a fresh temp file and runs init_db(). Use for direct DB tests."""
    import backend.db as db_module
    monkeypatch.setattr(db_module, "DB_PATH", tmp_path / "test.db")
    db_module.init_db()


@pytest.fixture
def client(tmp_path, monkeypatch):
    """TestClient with isolated DB. Loads real mock consumption + grid data at startup."""
    import backend.db as db_module
    import backend.loader as loader_module

    monkeypatch.setattr(db_module, "DB_PATH", tmp_path / "test.db")
    monkeypatch.setattr(loader_module, "USE_MOCK_DATA", True)
    monkeypatch.setattr(loader_module, "USE_MOCK_GRID_DATA", True)
    # Patch price flag defensively — exists after Slice 3, no-op before
    monkeypatch.setattr(loader_module, "USE_MOCK_PRICE_DATA", True, raising=False)

    from backend.main import app
    with TestClient(app) as c:
        yield c
