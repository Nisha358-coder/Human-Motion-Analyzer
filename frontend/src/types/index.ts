export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
  presence?: number;
}

export interface JointAngles {
  left_elbow?: number | null;
  right_elbow?: number | null;
  left_knee?: number | null;
  right_knee?: number | null;
  left_shoulder?: number | null;
  right_shoulder?: number | null;
  left_hip?: number | null;
  right_hip?: number | null;
}

export interface FrameMetric {
  frame_index: number;
  timestamp_sec: number;
  person_detected: boolean;
  confidence_score: number;
  framing_mode?: string;
  angles: JointAngles;
  landmarks?: Record<string, LandmarkPoint> | null;
}

export interface JointSummaryStats {
  mean?: number | null;
  min?: number | null;
  max?: number | null;
  std?: number | null;
  range_of_motion?: number | null;
  valid_frames_count: number;
}

export interface KinematicSymmetry {
  elbow_symmetry_pct?: number | null;
  knee_symmetry_pct?: number | null;
  shoulder_symmetry_pct?: number | null;
}

export interface AnalysisSummary {
  total_frames: number;
  processed_frames: number;
  detected_frames: number;
  detection_rate_pct: number;
  duration_sec: number;
  fps: number;
  resolution: string;
  framing_mode?: string;
  joint_stats: Record<string, JointSummaryStats>;
  symmetry: KinematicSymmetry;
}

export interface KeyframeInfo {
  frame_index: number;
  timestamp_sec: number;
  label: string;
  image_url: string;
}

export interface AnalysisResultResponse {
  id: string;
  filename: string;
  created_at: string;
  status: string;
  summary: AnalysisSummary;
  frames: FrameMetric[];
  annotated_video_url?: string | null;
  original_video_url?: string | null;
  thumbnail_url?: string | null;
  keyframes: KeyframeInfo[];
}

export interface AnalysisHistoryItem {
  id: string;
  filename: string;
  created_at: string;
  duration_sec: number;
  total_frames: number;
  detection_rate_pct: number;
  framing_mode?: string;
  thumbnail_url?: string | null;
  mean_knee_angle?: number | null;
  mean_elbow_angle?: number | null;
}

export interface HealthStatusResponse {
  status: string;
  backend_version: string;
  python_version: string;
  opencv_version: string;
  mediapipe_version: string;
  device_delegate: string;
  model_ready: boolean;
  storage_writable: boolean;
  database_connected: boolean;
}

export type PageId = 'overview' | 'analysis' | 'results' | 'history' | 'about' | 'status';

