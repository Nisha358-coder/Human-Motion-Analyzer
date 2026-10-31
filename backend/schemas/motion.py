from typing import Optional, Dict, List
from pydantic import BaseModel, Field


class LandmarkPoint(BaseModel):
    x: float = Field(..., description="Normalized X coordinate [0, 1]")
    y: float = Field(..., description="Normalized Y coordinate [0, 1]")
    z: Optional[float] = Field(None, description="Normalized Z coordinate (depth estimation)")
    visibility: Optional[float] = Field(None, description="Likelihood the landmark is visible and not occluded")
    presence: Optional[float] = Field(None, description="Likelihood the landmark is present in the frame")


class JointAngles(BaseModel):
    left_elbow: Optional[float] = Field(None, description="Left elbow angle in degrees (Shoulder-Elbow-Wrist)")
    right_elbow: Optional[float] = Field(None, description="Right elbow angle in degrees (Shoulder-Elbow-Wrist)")
    left_knee: Optional[float] = Field(None, description="Left knee angle in degrees (Hip-Knee-Ankle)")
    right_knee: Optional[float] = Field(None, description="Right knee angle in degrees (Hip-Knee-Ankle)")
    left_shoulder: Optional[float] = Field(None, description="Left shoulder angle in degrees (Hip-Shoulder-Elbow)")
    right_shoulder: Optional[float] = Field(None, description="Right shoulder angle in degrees (Hip-Shoulder-Elbow)")
    left_hip: Optional[float] = Field(None, description="Left hip angle in degrees (Shoulder-Hip-Knee)")
    right_hip: Optional[float] = Field(None, description="Right hip angle in degrees (Shoulder-Hip-Knee)")


class FrameMetric(BaseModel):
    frame_index: int
    timestamp_sec: float
    person_detected: bool
    confidence_score: float = Field(0.0, description="Confidence score of tracked in-frame landmarks")
    framing_mode: Optional[str] = Field("full_body", description="'full_body', 'upper_body', 'lower_body', or 'partial'")
    angles: JointAngles
    landmarks: Optional[Dict[str, LandmarkPoint]] = None


class JointSummaryStats(BaseModel):
    mean: Optional[float] = None
    min: Optional[float] = None
    max: Optional[float] = None
    std: Optional[float] = None
    range_of_motion: Optional[float] = None
    valid_frames_count: int = 0


class KinematicSymmetry(BaseModel):
    elbow_symmetry_pct: Optional[float] = None
    knee_symmetry_pct: Optional[float] = None
    shoulder_symmetry_pct: Optional[float] = None


class AnalysisSummary(BaseModel):
    total_frames: int
    processed_frames: int
    detected_frames: int
    detection_rate_pct: float
    duration_sec: float
    fps: float
    resolution: str
    framing_mode: Optional[str] = "full_body"
    joint_stats: Dict[str, JointSummaryStats]
    symmetry: KinematicSymmetry


class KeyframeInfo(BaseModel):
    frame_index: int
    timestamp_sec: float
    label: str
    image_url: str


class AnalysisResultResponse(BaseModel):
    id: str
    filename: str
    created_at: str
    status: str
    summary: AnalysisSummary
    frames: List[FrameMetric]
    annotated_video_url: Optional[str] = None
    original_video_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    keyframes: List[KeyframeInfo] = []


class AnalysisHistoryItem(BaseModel):
    id: str
    filename: str
    created_at: str
    duration_sec: float
    total_frames: int
    detection_rate_pct: float
    framing_mode: Optional[str] = "full_body"
    thumbnail_url: Optional[str] = None
    mean_knee_angle: Optional[float] = None
    mean_elbow_angle: Optional[float] = None


class HealthStatusResponse(BaseModel):
    status: str
    backend_version: str
    python_version: str
    opencv_version: str
    mediapipe_version: str
    device_delegate: str
    model_ready: bool
    storage_writable: bool
    database_connected: bool

