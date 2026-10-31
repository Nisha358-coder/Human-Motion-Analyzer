import csv
import io
import logging
import os
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, File, UploadFile, Query, HTTPException, status
from fastapi.responses import Response, JSONResponse

from backend.config import (
    UPLOADS_DIR,
    OUTPUTS_DIR,
    THUMBNAILS_DIR,
    ALLOWED_EXTENSIONS,
    MAX_UPLOAD_SIZE_BYTES,
    DEFAULT_CONFIDENCE_THRESHOLD
)
from backend.database import save_analysis, get_analysis_by_id
from backend.schemas.motion import AnalysisResultResponse
from backend.services.pose_detector import PoseDetectorService
from backend.services.video_processor import VideoProcessor

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["Analysis"])

# Lazy-loaded singletons
_detector_instance: Optional[PoseDetectorService] = None
_processor_instance: Optional[VideoProcessor] = None


def get_processor() -> VideoProcessor:
    global _detector_instance, _processor_instance
    if _detector_instance is None:
        _detector_instance = PoseDetectorService()
    if _processor_instance is None:
        _processor_instance = VideoProcessor(_detector_instance)
    return _processor_instance


@router.post("/analyze", response_model=AnalysisResultResponse)
async def analyze_video(
    file: UploadFile = File(...),
    sample_stride: int = Query(1, ge=1, le=10, description="Process every Nth frame"),
    confidence_threshold: float = Query(
        DEFAULT_CONFIDENCE_THRESHOLD,
        ge=0.1,
        le=1.0,
        description="Confidence threshold for joint landmarks"
    )
):
    """
    Upload and analyze human pose kinematics in a video file.
    Performs frame-by-frame pose landmark detection, joint-angle calculation,
    and produces summary kinematics with an annotated visual skeleton.
    """
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must have a valid filename."
        )

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{ext}'. Allowed extensions: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )

    analysis_id = str(uuid.uuid4())[:12]
    safe_filename = f"{analysis_id}_{Path(file.filename).name}"
    uploaded_video_path = UPLOADS_DIR / safe_filename

    # Stream file to disk while enforcing max file size
    bytes_read = 0
    try:
        with open(uploaded_video_path, "wb") as buffer:
            while chunk := await file.read(1024 * 1024):  # 1MB chunks
                bytes_read += len(chunk)
                if bytes_read > MAX_UPLOAD_SIZE_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Video exceeds maximum allowed limit of {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)}MB."
                    )
                buffer.write(chunk)
    except HTTPException:
        if uploaded_video_path.exists():
            uploaded_video_path.unlink()
        raise
    except Exception as e:
        if uploaded_video_path.exists():
            uploaded_video_path.unlink()
        logger.error(f"Failed to save uploaded file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to receive uploaded file on disk."
        )

    if bytes_read == 0:
        if uploaded_video_path.exists():
            uploaded_video_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes)."
        )

    # Process video through computer-vision engine
    processor = get_processor()
    try:
        result = processor.process_video(
            video_path=uploaded_video_path,
            analysis_id=analysis_id,
            sample_stride=sample_stride,
            confidence_threshold=confidence_threshold
        )
    except ValueError as ve:
        if uploaded_video_path.exists():
            uploaded_video_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid or corrupted video stream: {str(ve)}"
        )
    except Exception as e:
        logger.error(f"Error processing video {safe_filename}: {e}", exc_info=True)
        if uploaded_video_path.exists():
            uploaded_video_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal computer-vision processing error: {str(e)}"
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    summary = result["summary"]
    frames = result["frames"]
    keyframes = result["keyframes"]
    annotated_filename = result.get("annotated_video_filename")
    thumbnail_filename = result.get("thumbnail_filename")

    mean_knee = summary["joint_stats"]["left_knee"]["mean"] or summary["joint_stats"]["right_knee"]["mean"]
    mean_elbow = summary["joint_stats"]["left_elbow"]["mean"] or summary["joint_stats"]["right_elbow"]["mean"]

    # Persist in SQLite
    save_analysis(
        analysis_id=analysis_id,
        filename=file.filename,
        created_at=now_iso,
        status="completed",
        duration_sec=summary["duration_sec"],
        total_frames=summary["total_frames"],
        processed_frames=summary["processed_frames"],
        detected_frames=summary["detected_frames"],
        detection_rate_pct=summary["detection_rate_pct"],
        fps=summary["fps"],
        resolution=summary["resolution"],
        mean_knee_angle=mean_knee,
        mean_elbow_angle=mean_elbow,
        summary_dict=summary,
        frames_list=frames,
        annotated_video_filename=annotated_filename,
        original_video_filename=safe_filename,
        thumbnail_filename=thumbnail_filename,
        keyframes_list=keyframes,
        framing_mode=summary.get("framing_mode", "full_body")
    )

    return AnalysisResultResponse(
        id=analysis_id,
        filename=file.filename,
        created_at=now_iso,
        status="completed",
        summary=summary,
        frames=frames,
        annotated_video_url=f"/api/static/outputs/{annotated_filename}" if annotated_filename else None,
        original_video_url=f"/api/static/uploads/{safe_filename}",
        thumbnail_url=f"/api/static/thumbnails/{thumbnail_filename}" if thumbnail_filename else None,
        keyframes=keyframes
    )


@router.get("/analysis/{analysis_id}", response_model=AnalysisResultResponse)
def get_analysis(analysis_id: str):
    """Retrieve full analysis results by ID."""
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis with ID '{analysis_id}' was not found."
        )

    annot_url = f"/api/static/outputs/{record['annotated_video_filename']}" if record.get("annotated_video_filename") else None
    orig_url = f"/api/static/uploads/{record['original_video_filename']}" if record.get("original_video_filename") else None
    thumb_url = f"/api/static/thumbnails/{record['thumbnail_filename']}" if record.get("thumbnail_filename") else None

    return AnalysisResultResponse(
        id=record["id"],
        filename=record["filename"],
        created_at=record["created_at"],
        status=record["status"],
        summary=record["summary"],
        frames=record["frames"],
        annotated_video_url=annot_url,
        original_video_url=orig_url,
        thumbnail_url=thumb_url,
        keyframes=record.get("keyframes", [])
    )


@router.get("/analysis/{analysis_id}/export")
def export_analysis_data(analysis_id: str, format: str = Query("json", pattern="^(json|csv)$")):
    """Export frame-by-frame joint angle kinematic data as CSV or JSON."""
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis with ID '{analysis_id}' was not found."
        )

    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "frame_index", "timestamp_sec", "person_detected", "confidence_score",
            "left_elbow", "right_elbow", "left_knee", "right_knee",
            "left_shoulder", "right_shoulder", "left_hip", "right_hip"
        ])
        for f in record["frames"]:
            angles = f.get("angles", {})
            writer.writerow([
                f.get("frame_index"),
                f.get("timestamp_sec"),
                f.get("person_detected"),
                f.get("confidence_score"),
                angles.get("left_elbow", ""),
                angles.get("right_elbow", ""),
                angles.get("left_knee", ""),
                angles.get("right_knee", ""),
                angles.get("left_shoulder", ""),
                angles.get("right_shoulder", ""),
                angles.get("left_hip", ""),
                angles.get("right_hip", "")
            ])
        csv_content = output.getvalue()
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=motion_analysis_{analysis_id}.csv"}
        )

    return JSONResponse(
        content={
            "id": record["id"],
            "filename": record["filename"],
            "created_at": record["created_at"],
            "summary": record["summary"],
            "frames": record["frames"]
        },
        headers={"Content-Disposition": f"attachment; filename=motion_analysis_{analysis_id}.json"}
    )
