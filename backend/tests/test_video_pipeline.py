import io
import os
import tempfile
from pathlib import Path
import cv2
import numpy as np
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def create_synthetic_test_video(path: Path, num_frames: int = 10, fps: int = 10) -> None:
    """Create a real valid MP4 video using OpenCV."""
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(str(path), fourcc, float(fps), (320, 240))
    for i in range(num_frames):
        # Draw blank frame with frame counter text
        frame = np.zeros((240, 320, 3), dtype=np.uint8)
        cv2.putText(frame, f"Frame {i}", (50, 120), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)
        out.write(frame)
    out.release()


def test_end_to_end_synthetic_video_analysis_and_lifecycle():
    with tempfile.TemporaryDirectory() as tmpdir:
        video_file = Path(tmpdir) / "synthetic_test.mp4"
        create_synthetic_test_video(video_file, num_frames=10, fps=10)
        assert video_file.exists() and video_file.stat().st_size > 0

        # Upload and analyze
        with open(video_file, "rb") as f:
            response = client.post(
                "/api/analyze?sample_stride=1&confidence_threshold=0.5",
                files={"file": ("synthetic_test.mp4", f, "video/mp4")}
            )

        assert response.status_code == 200, f"Analysis failed: {response.text}"
        data = response.json()
        analysis_id = data["id"]
        assert data["status"] == "completed"
        assert data["filename"] == "synthetic_test.mp4"

        # Verification of honesty: Blank video with no human MUST report 0 detected frames
        summary = data["summary"]
        assert summary["total_frames"] == 10
        assert summary["processed_frames"] == 10
        assert summary["detected_frames"] == 0
        assert summary["detection_rate_pct"] == 0.0

        # Confirm all joint stats report 0 valid frames
        assert summary["joint_stats"]["left_knee"]["valid_frames_count"] == 0
        assert summary["joint_stats"]["left_knee"]["mean"] is None

        # Verify get analysis endpoint
        get_res = client.get(f"/api/analysis/{analysis_id}")
        assert get_res.status_code == 200
        assert get_res.json()["id"] == analysis_id

        # Verify CSV export
        csv_res = client.get(f"/api/analysis/{analysis_id}/export?format=csv")
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers["content-type"]
        assert "frame_index" in csv_res.text

        # Verify JSON export
        json_res = client.get(f"/api/analysis/{analysis_id}/export?format=json")
        assert json_res.status_code == 200
        assert json_res.json()["id"] == analysis_id

        # Verify history list includes new item
        hist_res = client.get("/api/history")
        assert hist_res.status_code == 200
        items = hist_res.json()
        assert any(item["id"] == analysis_id for item in items)

        # Delete item
        del_res = client.delete(f"/api/history/{analysis_id}")
        assert del_res.status_code == 200

        # Confirm deleted
        get_after_del = client.get(f"/api/analysis/{analysis_id}")
        assert get_after_del.status_code == 404

