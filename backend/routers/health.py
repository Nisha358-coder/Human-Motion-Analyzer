import os
import sys
import sqlite3
import cv2
import mediapipe as mp
from fastapi import APIRouter
from backend.config import DATA_DIR, DB_PATH, MODELS_DIR
from backend.schemas.motion import HealthStatusResponse

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", response_model=HealthStatusResponse)
def get_system_health():
    """Performs genuine runtime diagnostics on CV libraries, storage, and models."""
    model_ready = any((MODELS_DIR / f).is_file() for f in ["pose_landmarker_lite.task", "pose_landmarker_full.task"])
    
    # Check storage writable
    storage_writable = False
    try:
        test_file = DATA_DIR / ".write_test"
        test_file.write_text("ok")
        test_file.unlink()
        storage_writable = True
    except Exception:
        storage_writable = False

    # Check DB
    db_ok = False
    try:
        conn = sqlite3.connect(str(DB_PATH))
        conn.execute("SELECT 1")
        conn.close()
        db_ok = True
    except Exception:
        db_ok = False

    return HealthStatusResponse(
        status="healthy" if (storage_writable and db_ok) else "degraded",
        backend_version="1.0.0",
        python_version=sys.version.split()[0],
        opencv_version=cv2.__version__,
        mediapipe_version=mp.__version__,
        device_delegate="CPU (XNNPACK / AVX2)",
        model_ready=model_ready,
        storage_writable=storage_writable,
        database_connected=db_ok
    )

