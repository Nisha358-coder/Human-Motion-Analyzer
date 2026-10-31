import logging
import math
import os
import time
from pathlib import Path
from typing import Dict, List, Any, Optional, Tuple
import cv2
import numpy as np

from backend.config import OUTPUTS_DIR, THUMBNAILS_DIR, DEFAULT_CONFIDENCE_THRESHOLD
from backend.services.geometry import (
    PoseLandmarkIndex,
    POSE_CONNECTIONS,
    calculate_joint_angles_from_landmarks,
    compute_summary_statistics,
    compute_symmetry_score
)
from backend.services.pose_detector import PoseDetectorService

logger = logging.getLogger(__name__)


class VideoProcessor:
    """
    Core video decoding and human motion analysis engine.
    Performs frame-by-frame pose landmark extraction, vector geometry,
    skeletal rendering, keyframe capture, and summary aggregation.
    """

    def __init__(self, detector: PoseDetectorService):
        self.detector = detector

    def process_video(
        self,
        video_path: Path,
        analysis_id: str,
        sample_stride: int = 1,
        confidence_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD
    ) -> Dict[str, Any]:
        """
        Process uploaded video file and produce complete kinematic analysis.
        
        Args:
            video_path: Path to video file on disk
            analysis_id: Unique analysis identifier
            sample_stride: Frame step (1 = every frame, 2 = every 2nd frame)
            confidence_threshold: Minimum landmark visibility to accept angle
            
        Returns:
            Dictionary with summary metrics, frame-by-frame data, and asset filenames
        """
        if not video_path.exists():
            raise FileNotFoundError(f"Video file not found at {video_path}")

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise ValueError(f"Could not open or decode video file: {video_path.name}")

        # Automatically handle video orientation metadata (e.g. from smartphones / webcams)
        if hasattr(cv2, 'CAP_PROP_ORIENTATION_AUTO'):
            cap.set(cv2.CAP_PROP_ORIENTATION_AUTO, 1)

        try:
            total_video_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = float(cap.get(cv2.CAP_PROP_FPS))

            # Inspect actual decoded frame dimensions
            ret_probe, probe_frame = cap.read()
            if ret_probe and probe_frame is not None:
                height, width = probe_frame.shape[:2]
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            else:
                width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
                height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

            # Handle missing or invalid video metadata
            if fps <= 0 or not math.isfinite(fps):
                fps = 30.0
            if total_video_frames <= 0:
                total_video_frames = 1
            if width <= 0 or height <= 0:
                width, height = 640, 480

            duration_sec = round(total_video_frames / fps, 2)
            resolution_str = f"{width}x{height}"

            # Adapt stride if video is exceptionally long (> 1500 frames) to maintain interactive speed
            effective_stride = max(1, sample_stride)
            if total_video_frames > 1500 and effective_stride == 1:
                effective_stride = 2

            # Prepare annotated video writer
            annotated_video_filename = f"{analysis_id}_annotated.mp4"
            annotated_video_path = OUTPUTS_DIR / annotated_video_filename
            
            # Use 'avc1' or 'mp4v' for Windows mp4 output
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            effective_fps = max(1.0, fps / effective_stride)
            out_writer = cv2.VideoWriter(
                str(annotated_video_path),
                fourcc,
                effective_fps,
                (width, height)
            )

            frames_data: List[Dict[str, Any]] = []
            detected_frames_count = 0
            processed_frames_count = 0

            # Store key candidate frames
            thumbnail_filename = f"{analysis_id}_thumb.jpg"
            thumbnail_path = THUMBNAILS_DIR / thumbnail_filename
            thumbnail_saved = False

            keyframe_candidates: List[Tuple[float, str, np.ndarray, int]] = []
            min_knee_angle = float('inf')
            min_elbow_angle = float('inf')
            max_knee_kf: Optional[Tuple[str, np.ndarray, int, float]] = None
            max_elbow_kf: Optional[Tuple[str, np.ndarray, int, float]] = None

            raw_frame_idx = 0
            while True:
                ret, frame = cap.read()
                if not ret:
                    break

                if raw_frame_idx % effective_stride != 0:
                    raw_frame_idx += 1
                    continue

                timestamp_sec = round(raw_frame_idx / fps, 3)
                processed_frames_count += 1

                # Detect pose landmarks
                has_person, landmarks, conf_score, framing_mode = self.detector.detect_landmarks(frame)

                angles_dict: Dict[str, Optional[float]] = {
                    "left_elbow": None,
                    "right_elbow": None,
                    "left_knee": None,
                    "right_knee": None,
                    "left_shoulder": None,
                    "right_shoulder": None,
                    "left_hip": None,
                    "right_hip": None
                }

                annotated_frame = frame.copy()

                if has_person:
                    detected_frames_count += 1
                    angles_dict = calculate_joint_angles_from_landmarks(
                        landmarks,
                        confidence_threshold=confidence_threshold
                    )

                    # Draw skeleton and HUD
                    self._draw_pose_skeleton(annotated_frame, landmarks, width, height)
                    self._draw_hud(annotated_frame, timestamp_sec, raw_frame_idx, angles_dict, conf_score, framing_mode)

                    # Save first clean detected frame as thumbnail
                    if not thumbnail_saved:
                        cv2.imwrite(str(thumbnail_path), annotated_frame)
                        thumbnail_saved = True

                    # Track key movement events (peak flexion)
                    lk = angles_dict.get("left_knee")
                    rk = angles_dict.get("right_knee")
                    knee_angle = min(lk or 180.0, rk or 180.0)
                    if knee_angle < min_knee_angle and knee_angle < 160.0:
                        min_knee_angle = knee_angle
                        max_knee_kf = ("Maximum Knee Flexion", annotated_frame.copy(), raw_frame_idx, timestamp_sec)

                    le = angles_dict.get("left_elbow")
                    re = angles_dict.get("right_elbow")
                    elbow_angle = min(le or 180.0, re or 180.0)
                    if elbow_angle < min_elbow_angle and elbow_angle < 150.0:
                        min_elbow_angle = elbow_angle
                        max_elbow_kf = ("Maximum Elbow Flexion", annotated_frame.copy(), raw_frame_idx, timestamp_sec)
                else:
                    # Draw "No Subject Detected" HUD
                    cv2.putText(
                        annotated_frame,
                        "NO POSE DETECTED",
                        (30, 50),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.8,
                        (0, 0, 230),
                        2,
                        cv2.LINE_AA
                    )

                # Write annotated frame
                if out_writer and out_writer.isOpened():
                    out_writer.write(annotated_frame)

                # Convert landmarks to serializable dict for frontend
                serialized_lms = None
                if has_person:
                    serialized_lms = {
                        str(k): {
                            "x": round(v["x"], 4),
                            "y": round(v["y"], 4),
                            "z": round(v["z"], 4),
                            "visibility": round(v["visibility"], 2),
                            "presence": round(v["presence"], 2),
                            "confidence": round(v.get("confidence", 0.0), 2)
                        } for k, v in landmarks.items()
                    }

                frames_data.append({
                    "frame_index": raw_frame_idx,
                    "timestamp_sec": timestamp_sec,
                    "person_detected": has_person,
                    "confidence_score": conf_score,
                    "framing_mode": framing_mode,
                    "angles": angles_dict,
                    "landmarks": serialized_lms
                })

                raw_frame_idx += 1

            # Release video handles
            cap.release()
            if out_writer:
                out_writer.release()

            # Fallback thumbnail if no pose was detected throughout video
            if not thumbnail_saved and processed_frames_count > 0:
                cv2.imwrite(str(thumbnail_path), frame if 'frame' in locals() and frame is not None else np.zeros((240, 320, 3), dtype=np.uint8))
                thumbnail_saved = True

            # Save keyframes
            keyframes_list: List[Dict[str, Any]] = []
            kf_idx = 0

            # Initial keyframe
            if thumbnail_saved:
                keyframes_list.append({
                    "frame_index": 0,
                    "timestamp_sec": 0.0,
                    "label": "Initial Frame",
                    "image_url": f"/api/static/thumbnails/{thumbnail_filename}"
                })

            # Peak knee flexion keyframe
            if max_knee_kf:
                label, img, f_idx, t_sec = max_knee_kf
                kf_fname = f"{analysis_id}_kf_knee_{kf_idx}.jpg"
                cv2.imwrite(str(OUTPUTS_DIR / kf_fname), img)
                keyframes_list.append({
                    "frame_index": f_idx,
                    "timestamp_sec": t_sec,
                    "label": label,
                    "image_url": f"/api/static/outputs/{kf_fname}"
                })
                kf_idx += 1

            # Peak elbow flexion keyframe
            if max_elbow_kf and (not max_knee_kf or abs(max_elbow_kf[2] - max_knee_kf[2]) > 5):
                label, img, f_idx, t_sec = max_elbow_kf
                kf_fname = f"{analysis_id}_kf_elbow_{kf_idx}.jpg"
                cv2.imwrite(str(OUTPUTS_DIR / kf_fname), img)
                keyframes_list.append({
                    "frame_index": f_idx,
                    "timestamp_sec": t_sec,
                    "label": label,
                    "image_url": f"/api/static/outputs/{kf_fname}"
                })
                kf_idx += 1

            # Compute aggregate metrics
            detection_rate_pct = round(
                (detected_frames_count / max(1, processed_frames_count)) * 100.0, 1
            )

            # Determine dominant framing mode across detected frames
            detected_framings = [f.get("framing_mode") for f in frames_data if f.get("person_detected")]
            upper_count = sum(1 for m in detected_framings if m == "upper_body")
            full_count = sum(1 for m in detected_framings if m == "full_body")
            lower_count = sum(1 for m in detected_framings if m == "lower_body")

            if full_count >= upper_count and full_count >= lower_count and full_count > 0:
                dominant_framing = "full_body"
            elif upper_count >= lower_count and upper_count > 0:
                dominant_framing = "upper_body"
            elif lower_count > 0:
                dominant_framing = "lower_body"
            else:
                dominant_framing = "partial" if detected_frames_count > 0 else "none"

            # Joint stats
            joint_names = [
                "left_elbow", "right_elbow", "left_knee", "right_knee",
                "left_shoulder", "right_shoulder", "left_hip", "right_hip"
            ]
            joint_stats: Dict[str, Any] = {}
            for j in joint_names:
                vals = [f["angles"][j] for f in frames_data if f["angles"].get(j) is not None]
                joint_stats[j] = compute_summary_statistics(vals)

            # Symmetry metrics
            symmetry = {
                "elbow_symmetry_pct": compute_symmetry_score(
                    joint_stats["left_elbow"]["mean"],
                    joint_stats["right_elbow"]["mean"]
                ),
                "knee_symmetry_pct": compute_symmetry_score(
                    joint_stats["left_knee"]["mean"],
                    joint_stats["right_knee"]["mean"]
                ),
                "shoulder_symmetry_pct": compute_symmetry_score(
                    joint_stats["left_shoulder"]["mean"],
                    joint_stats["right_shoulder"]["mean"]
                ),
            }

            summary = {
                "total_frames": total_video_frames,
                "processed_frames": processed_frames_count,
                "detected_frames": detected_frames_count,
                "detection_rate_pct": detection_rate_pct,
                "duration_sec": duration_sec,
                "fps": round(fps, 1),
                "resolution": resolution_str,
                "framing_mode": dominant_framing,
                "joint_stats": joint_stats,
                "symmetry": symmetry
            }

            # Check if annotated video file was generated
            has_video_output = annotated_video_path.exists() and annotated_video_path.stat().st_size > 1000

            return {
                "summary": summary,
                "frames": frames_data,
                "annotated_video_filename": annotated_video_filename if has_video_output else None,
                "thumbnail_filename": thumbnail_filename if thumbnail_saved else None,
                "keyframes": keyframes_list
            }

        finally:
            cap.release()

    def _draw_pose_skeleton(
        self,
        frame: np.ndarray,
        landmarks: Dict[int, Dict[str, float]],
        w: int,
        h: int
    ) -> None:
        """Draw research-grade biometric skeleton overlay on frame."""
        # Draw limb connections (only within image boundaries)
        for start_idx, end_idx in POSE_CONNECTIONS:
            lm_start = landmarks.get(start_idx)
            lm_end = landmarks.get(end_idx)
            if not lm_start or not lm_end:
                continue

            # Ensure landmarks are confident and in-bounds
            conf_start = min(lm_start.get("visibility", 1.0), lm_start.get("presence", 1.0))
            conf_end = min(lm_end.get("visibility", 1.0), lm_end.get("presence", 1.0))
            if conf_start < 0.35 or conf_end < 0.35:
                continue

            if not (-0.05 <= lm_start["y"] <= 1.05 and -0.05 <= lm_end["y"] <= 1.05):
                continue
            if not (-0.05 <= lm_start["x"] <= 1.05 and -0.05 <= lm_end["x"] <= 1.05):
                continue

            x1, y1 = int(lm_start["x"] * w), int(lm_start["y"] * h)
            x2, y2 = int(lm_end["x"] * w), int(lm_end["y"] * h)

            # Distinct styling for body parts
            # Left side: Cyan-blue (BGR: 235, 195, 30), Right side: Violet-purple (BGR: 200, 70, 230)
            if start_idx % 2 == 1 and end_idx % 2 == 1:
                color = (235, 195, 30)  # Left limb - Cyan-blue
            elif start_idx % 2 == 0 and end_idx % 2 == 0:
                color = (200, 70, 230)  # Right limb - Violet-purple
            else:
                color = (180, 220, 240) # Central torso - Pale cyan

            cv2.line(frame, (x1, y1), (x2, y2), color, 3, cv2.LINE_AA)

        # Draw joint nodes (only in-bounds)
        for idx, lm in landmarks.items():
            conf = min(lm.get("visibility", 1.0), lm.get("presence", 1.0))
            if conf < 0.35:
                continue
            if not (-0.05 <= lm["y"] <= 1.05 and -0.05 <= lm["x"] <= 1.05):
                continue

            x, y = int(lm["x"] * w), int(lm["y"] * h)

            # Outer ring
            cv2.circle(frame, (x, y), 5, (255, 255, 255), -1, cv2.LINE_AA)
            # Inner core
            core_color = (245, 140, 20) if idx % 2 == 1 else (190, 40, 230)
            cv2.circle(frame, (x, y), 3, core_color, -1, cv2.LINE_AA)

    def _draw_hud(
        self,
        frame: np.ndarray,
        timestamp_sec: float,
        frame_idx: int,
        angles: Dict[str, Optional[float]],
        conf: float,
        framing_mode: str = "full_body"
    ) -> None:
        """Render HUD metrics on frame."""
        # Semitransparent background panel
        overlay = frame.copy()
        panel_height = 125 if framing_mode == "upper_body" else 125
        cv2.rectangle(overlay, (15, 15), (310, panel_height), (15, 15, 20), -1)
        cv2.addWeighted(overlay, 0.65, frame, 0.35, 0, frame)

        # Border
        cv2.rectangle(frame, (15, 15), (310, panel_height), (80, 90, 110), 1)

        # Text information
        cv2.putText(frame, f"TIME: {timestamp_sec:.2f}s  |  FRAME: {frame_idx}", (25, 40),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (220, 230, 240), 1, cv2.LINE_AA)

        conf_pct = int(conf * 100)
        mode_label = "FULL BODY" if framing_mode == "full_body" else ("UPPER BODY" if framing_mode == "upper_body" else "PARTIAL")
        cv2.putText(frame, f"TRACK: {conf_pct}% ({mode_label})", (25, 60),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.42, (100, 240, 160), 1, cv2.LINE_AA)

        le = f"{angles['left_elbow']} deg" if angles.get('left_elbow') is not None else "--"
        re = f"{angles['right_elbow']} deg" if angles.get('right_elbow') is not None else "--"
        cv2.putText(frame, f"L-ELBOW: {le} | R-ELBOW: {re}", (25, 82),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.40, (230, 200, 70), 1, cv2.LINE_AA)

        if framing_mode == "upper_body":
            ls = f"{angles['left_shoulder']} deg" if angles.get('left_shoulder') is not None else "--"
            rs = f"{angles['right_shoulder']} deg" if angles.get('right_shoulder') is not None else "--"
            cv2.putText(frame, f"L-SHLDR: {ls} | R-SHLDR: {rs}", (25, 102),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.40, (190, 100, 240), 1, cv2.LINE_AA)
            cv2.putText(frame, "KNEES: Outside camera frame", (25, 118),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.35, (140, 150, 170), 1, cv2.LINE_AA)
        else:
            lk = f"{angles['left_knee']} deg" if angles.get('left_knee') is not None else "--"
            rk = f"{angles['right_knee']} deg" if angles.get('right_knee') is not None else "--"
            cv2.putText(frame, f"L-KNEE: {lk} | R-KNEE: {rk}", (25, 102),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.40, (190, 100, 240), 1, cv2.LINE_AA)

