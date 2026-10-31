import sqlite3
import json
import logging
from typing import List, Optional, Dict, Any
from pathlib import Path
from backend.config import DB_PATH, UPLOADS_DIR, OUTPUTS_DIR, THUMBNAILS_DIR

logger = logging.getLogger(__name__)


def get_db_connection() -> sqlite3.Connection:
    """Return a connection to the SQLite database with dictionary cursor."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Initialize database tables if they do not exist."""
    conn = get_db_connection()
    try:
        with conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS analyses (
                    id TEXT PRIMARY KEY,
                    filename TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    status TEXT NOT NULL,
                    duration_sec REAL DEFAULT 0.0,
                    total_frames INTEGER DEFAULT 0,
                    processed_frames INTEGER DEFAULT 0,
                    detected_frames INTEGER DEFAULT 0,
                    detection_rate_pct REAL DEFAULT 0.0,
                    fps REAL DEFAULT 0.0,
                    resolution TEXT DEFAULT '',
                    framing_mode TEXT DEFAULT 'full_body',
                    mean_knee_angle REAL,
                    mean_elbow_angle REAL,
                    summary_json TEXT NOT NULL,
                    frames_json TEXT NOT NULL,
                    annotated_video_filename TEXT,
                    original_video_filename TEXT,
                    thumbnail_filename TEXT,
                    keyframes_json TEXT
                )
            """)
            try:
                conn.execute("ALTER TABLE analyses ADD COLUMN framing_mode TEXT DEFAULT 'full_body'")
            except Exception:
                pass
        logger.info(f"Database initialized at {DB_PATH}")
    finally:
        conn.close()


# Auto-initialize database on import so tables always exist
init_db()


def save_analysis(
    analysis_id: str,
    filename: str,
    created_at: str,
    status: str,
    duration_sec: float,
    total_frames: int,
    processed_frames: int,
    detected_frames: int,
    detection_rate_pct: float,
    fps: float,
    resolution: str,
    mean_knee_angle: Optional[float],
    mean_elbow_angle: Optional[float],
    summary_dict: Dict[str, Any],
    frames_list: List[Dict[str, Any]],
    annotated_video_filename: Optional[str] = None,
    original_video_filename: Optional[str] = None,
    thumbnail_filename: Optional[str] = None,
    keyframes_list: Optional[List[Dict[str, Any]]] = None,
    framing_mode: str = "full_body"
) -> None:
    """Persist a completed or failed motion analysis to SQLite."""
    conn = get_db_connection()
    try:
        with conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO analyses (
                    id, filename, created_at, status, duration_sec,
                    total_frames, processed_frames, detected_frames, detection_rate_pct,
                    fps, resolution, mean_knee_angle, mean_elbow_angle,
                    summary_json, frames_json, annotated_video_filename,
                    original_video_filename, thumbnail_filename, keyframes_json, framing_mode
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    analysis_id,
                    filename,
                    created_at,
                    status,
                    duration_sec,
                    total_frames,
                    processed_frames,
                    detected_frames,
                    detection_rate_pct,
                    fps,
                    resolution,
                    mean_knee_angle,
                    mean_elbow_angle,
                    json.dumps(summary_dict),
                    json.dumps(frames_list),
                    annotated_video_filename,
                    original_video_filename,
                    thumbnail_filename,
                    json.dumps(keyframes_list or []),
                    framing_mode
                ),
            )
    finally:
        conn.close()


def get_analysis_by_id(analysis_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve full analysis result by its ID."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
        row = cursor.fetchone()
        if not row:
            return None

        data = dict(row)
        data["summary"] = json.loads(data["summary_json"])
        data["frames"] = json.loads(data["frames_json"])
        data["keyframes"] = json.loads(data["keyframes_json"]) if data["keyframes_json"] else []
        return data
    finally:
        conn.close()


def list_all_analyses() -> List[Dict[str, Any]]:
    """List summary records of all analyses ordered by created_at DESC."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, filename, created_at, duration_sec, total_frames,
                   detection_rate_pct, thumbnail_filename, mean_knee_angle, mean_elbow_angle, framing_mode
            FROM analyses
            ORDER BY created_at DESC
        """)
        rows = cursor.fetchall()
        results = []
        for row in rows:
            d = dict(row)
            d["thumbnail_url"] = f"/api/static/thumbnails/{d['thumbnail_filename']}" if d.get("thumbnail_filename") else None
            results.append(d)
        return results
    finally:
        conn.close()


def delete_analysis_by_id(analysis_id: str) -> bool:
    """Delete an analysis record and its associated physical files."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
        row = cursor.fetchone()
        if not row:
            return False

        data = dict(row)

        # Delete physical files
        if data.get("original_video_filename"):
            orig = UPLOADS_DIR / data["original_video_filename"]
            if orig.exists():
                try:
                    orig.unlink()
                except Exception as e:
                    logger.warning(f"Failed to delete original video: {e}")

        if data.get("annotated_video_filename"):
            annot = OUTPUTS_DIR / data["annotated_video_filename"]
            if annot.exists():
                try:
                    annot.unlink()
                except Exception as e:
                    logger.warning(f"Failed to delete annotated video: {e}")

        if data.get("thumbnail_filename"):
            thumb = THUMBNAILS_DIR / data["thumbnail_filename"]
            if thumb.exists():
                try:
                    thumb.unlink()
                except Exception as e:
                    logger.warning(f"Failed to delete thumbnail: {e}")

        # Delete keyframe images
        keyframes_str = data.get("keyframes_json")
        if keyframes_str:
            try:
                keyframes = json.loads(keyframes_str)
                for kf in keyframes:
                    img_url = kf.get("image_url", "")
                    if "/api/static/outputs/" in img_url:
                        fname = img_url.split("/api/static/outputs/")[-1]
                        kfile = OUTPUTS_DIR / fname
                        if kfile.exists():
                            kfile.unlink()
            except Exception:
                pass

        # Remove from SQLite
        with conn:
            conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        return True
    finally:
        conn.close()
