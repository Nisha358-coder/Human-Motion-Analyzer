import os
from pathlib import Path

# Paths
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
OUTPUTS_DIR = DATA_DIR / "outputs"
THUMBNAILS_DIR = DATA_DIR / "thumbnails"
MODELS_DIR = BACKEND_DIR / "models"
DB_PATH = DATA_DIR / "motion_analysis.db"

# Create required directories
for d in [DATA_DIR, UPLOADS_DIR, OUTPUTS_DIR, THUMBNAILS_DIR, MODELS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

# Processing parameters
MAX_UPLOAD_SIZE_MB = 100
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024
DEFAULT_CONFIDENCE_THRESHOLD = 0.35
ALLOWED_EXTENSIONS = {".mp4", ".avi", ".mov", ".webm", ".mkv"}

# MediaPipe model URLs
MODEL_URLS = {
    "lite": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
    "full": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task"
}
# Prefer the full model if downloaded, fallback to lite
DEFAULT_MODEL_NAME = "full" if (MODELS_DIR / "pose_landmarker_full.task").is_file() else "lite"

