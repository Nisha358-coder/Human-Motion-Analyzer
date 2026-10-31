import io
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_reject_unsupported_file_extension():
    response = client.post(
        "/api/analyze",
        files={"file": ("test_document.txt", b"plain text data", "text/plain")}
    )
    assert response.status_code == 400
    assert "Unsupported format" in response.json()["detail"]


def test_reject_empty_video_file():
    response = client.post(
        "/api/analyze",
        files={"file": ("empty.mp4", b"", "video/mp4")}
    )
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_nonexistent_analysis_returns_404():
    response = client.get("/api/analysis/non_existent_id_9999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_delete_nonexistent_analysis_returns_404():
    response = client.delete("/api/history/non_existent_id_9999")
    assert response.status_code == 404

